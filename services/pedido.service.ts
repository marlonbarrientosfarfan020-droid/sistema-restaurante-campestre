import {
  EstadoPedido,
  OrigenPedido,
} from "@/app/generated/prisma/client";

import { AppError } from "@/lib/errors";
import { ejecutarConIdempotencia } from "@/lib/idempotency";
import { generarCodigo } from "@/lib/utils";
import { pedidoRepository } from "@/repositories/pedido.repository";
import { printerService } from "@/services/printer.service";

import type { CrearPedidoDTO } from "@/types/pedido";

type EstadoOperacion = "RECIBIDO" | "PREPARANDO" | "LISTO" | "ANULADO";

const TRANSICIONES_OPERACION: Record<EstadoOperacion, EstadoPedido> = {
  RECIBIDO: EstadoPedido.RECIBIDO,
  PREPARANDO: EstadoPedido.PREPARANDO,
  LISTO: EstadoPedido.LISTO,
  ANULADO: EstadoPedido.ANULADO,
};

const TRANSICIONES_ENTREGA: Record<"EN_ENTREGA" | "ENTREGADO", EstadoPedido> = {
  EN_ENTREGA: EstadoPedido.EN_ENTREGA,
  ENTREGADO: EstadoPedido.ENTREGADO,
};

function esErrorUnicidadNumero(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const codigo = (error as { code?: string }).code;
  return (
    codigo === "P2002" ||
    error.message.includes("Unique constraint") ||
    error.message.includes("Pedido_sucursalId_numero_key")
  );
}

function manejarErrorEstadoPedido(error: unknown): never {
  if (error instanceof Error && error.message === "PEDIDO_NO_EXISTE") {
    throw new AppError("El pedido no fue encontrado.", 404);
  }

  if (error instanceof Error && error.message === "TRANSICION_ESTADO_INVALIDA") {
    throw new AppError(
      "No se puede realizar ese cambio desde el estado actual del pedido.",
      409
    );
  }

  if (error instanceof Error && error.message.startsWith("STOCK_INSUFICIENTE|")) {
    const [, nombre, solicitado, disponible] = error.message.split("|");
    throw new AppError(
      `No se puede confirmar el pedido. Stock insuficiente para ${nombre}. Disponible: ${disponible}. Solicitado: ${solicitado}.`,
      409
    );
  }

  if (error instanceof Error && error.message.startsWith("PRODUCTO_NO_DISPONIBLE|")) {
    const [, producto] = error.message.split("|");
    throw new AppError(
      `No se puede confirmar el pedido porque ${producto} ya no está disponible.`,
      409
    );
  }

  throw error;
}

export class PedidoService {
  async crear(datos: CrearPedidoDTO) {
    const atencionId = datos.atencionId?.trim() || undefined;
    const mesaId = datos.mesaId?.trim() || undefined;
    const qrCode = datos.qrCode?.trim() || undefined;
    const sucursalId = datos.sucursalId?.trim();
    const registradoPorId = datos.registradoPorId?.trim() || undefined;
    const origen = datos.origen;

    if (!sucursalId) {
      throw new AppError("La sucursal es obligatoria.", 400);
    }

    if (!["CLIENTE_QR", "MOZO", "CAJA"].includes(origen)) {
      throw new AppError("El origen del pedido no es válido.", 400);
    }

    if (!atencionId && !(origen === "CLIENTE_QR" && mesaId)) {
      throw new AppError("La atención o la mesa activa es obligatoria.", 400);
    }

    if (!Array.isArray(datos.detalles) || datos.detalles.length === 0) {
      throw new AppError("El pedido debe contener al menos un producto.", 400);
    }

    const { data } = await ejecutarConIdempotencia(
      `pedido:crear:${sucursalId}`,
      datos.idempotencyKey,
      async () => {
        if (atencionId) {
          const atencion = await pedidoRepository.obtenerAtencionActiva(
            atencionId,
            sucursalId
          );
          if (!atencion) {
            throw new AppError(
              "La atención no existe, pertenece a otra sucursal o ya fue cerrada.",
              409
            );
          }
          if (mesaId && atencion.mesa.id !== mesaId) {
            throw new AppError(
              "La atención indicada no corresponde a la mesa seleccionada.",
              400
            );
          }
        } else if (mesaId) {
          const mesa = await pedidoRepository.obtenerMesaParaPedidoQr(
            mesaId,
            sucursalId,
            qrCode
          );
          if (!mesa) {
            throw new AppError(
              "La mesa no existe, está inactiva o el código QR no es válido.",
              404
            );
          }
          if (mesa.estado === "LIMPIEZA") {
            throw new AppError(
              "La mesa se encuentra en limpieza en este momento.",
              409
            );
          }
        }

        const idsCadaLinea = datos.detalles.map((d) => d.productoId?.trim() ?? "");
        if (idsCadaLinea.some((id) => !id)) {
          throw new AppError(
            "Todos los productos del pedido deben tener un identificador válido.",
            400
          );
        }

        const productoIdsUnicos = Array.from(new Set(idsCadaLinea));
        const productos = await pedidoRepository.obtenerProductos(
          sucursalId,
          productoIdsUnicos
        );

        if (productos.length !== productoIdsUnicos.length) {
          throw new AppError(
            "Uno o más productos no existen, están inactivos o agotados.",
            400
          );
        }

        const productosPorId = new Map(productos.map((p) => [p.id, p]));
        const acumuladoPorProducto = new Map<string, number>();

        const detallesValidados = datos.detalles.map((detalle) => {
          const cantidad = Number(detalle.cantidad);

          if (
            !Number.isFinite(cantidad) ||
            !Number.isInteger(cantidad) ||
            cantidad <= 0 ||
            cantidad > 100
          ) {
            throw new AppError(
              "La cantidad de cada producto debe ser un número entero entre 1 y 100.",
              400
            );
          }

          const productoIdLimpio = detalle.productoId.trim();
          const producto = productosPorId.get(productoIdLimpio);

          if (!producto) {
            throw new AppError("Producto no disponible.", 400);
          }

          const totalSolicitadoProducto =
            (acumuladoPorProducto.get(producto.id) ?? 0) + cantidad;
          acumuladoPorProducto.set(producto.id, totalSolicitadoProducto);

          if (
            producto.controlaStock &&
            totalSolicitadoProducto > Number(producto.stockActual)
          ) {
            throw new AppError(
              `Stock insuficiente para ${producto.nombre}. Disponible: ${Number(
                producto.stockActual
              )}. Solicitado: ${totalSolicitadoProducto}.`,
              409
            );
          }

          // Precio siempre verificado desde PostgreSQL (nunca desde el cliente)
          const precioUnitario = Number(producto.precioVenta);
          const subtotalLinea =
            Math.round(cantidad * precioUnitario * 100) / 100;

          return {
            productoId: producto.id,
            cantidad,
            precioUnitario,
            subtotal: subtotalLinea,
            observacion: detalle.observacion?.trim() || undefined,
          };
        });

        const subtotal =
          Math.round(
            detallesValidados.reduce((acc, d) => acc + d.subtotal, 0) * 100
          ) / 100;

        // Reintento automático ante colisión concurrente de correlativo PED-XXXXX
        let ultimoError: unknown;
        for (let intento = 0; intento < 6; intento++) {
          const ultimoPedido = await pedidoRepository.obtenerUltimoPedido(
            sucursalId
          );
          const ultimoNumero = ultimoPedido
            ? Number(ultimoPedido.numero.replace("PED-", ""))
            : 0;
          const siguienteNumero =
            (Number.isFinite(ultimoNumero) ? ultimoNumero : 0) + 1 + intento;
          const numero = generarCodigo("PED", siguienteNumero);

          try {
            const nuevoPedido = await pedidoRepository.crear({
              sucursalId,
              atencionId,
              mesaId,
              qrCode,
              registradoPorId,
              numero,
              origen: OrigenPedido[origen as keyof typeof OrigenPedido],
              observacion: datos.observacion?.trim() || undefined,
              subtotal,
              detalles: detallesValidados,
            });

            printerService.imprimirComandaDoble(nuevoPedido.id).catch((err) => {
              console.warn(
                "[AutoPrint Dual] No se pudo enviar comanda a las impresoras térmicas:",
                err
              );
            });

            return nuevoPedido;
          } catch (error) {
            if (esErrorUnicidadNumero(error) && intento < 5) {
              ultimoError = error;
              continue;
            }

            if (error instanceof Error) {
              if (error.message === "ATENCION_NO_DISPONIBLE") {
                throw new AppError(
                  "La atención ya no está disponible para recibir pedidos.",
                  409
                );
              }
              if (error.message === "ATENCION_CUENTA_SOLICITADA") {
                throw new AppError(
                  "La cuenta de esta mesa ya fue solicitada o pagada. No se admiten nuevos pedidos.",
                  409
                );
              }
              if (error.message === "ATENCION_MESA_INCORRECTA") {
                throw new AppError(
                  "La atención indicada no corresponde a esta mesa.",
                  400
                );
              }
              if (error.message === "MESA_NO_DISPONIBLE") {
                throw new AppError(
                  "La mesa indicada no existe o se encuentra inactiva.",
                  404
                );
              }
              if (error.message === "QR_MESA_INVALIDO") {
                throw new AppError(
                  "El código QR no corresponde a la mesa seleccionada.",
                  403
                );
              }
              if (error.message === "MESA_EN_LIMPIEZA") {
                throw new AppError(
                  "La mesa se encuentra temporalmente en limpieza.",
                  409
                );
              }
              if (error.message.startsWith("STOCK_INSUFICIENTE|")) {
                const [, nombre, solicitado, disponible] = error.message.split("|");
                throw new AppError(
                  `Stock insuficiente para ${nombre}. Disponible: ${disponible}. Solicitado: ${solicitado}.`,
                  409
                );
              }
              if (error.message.startsWith("PRODUCTO_NO_DISPONIBLE|")) {
                const [, producto] = error.message.split("|");
                throw new AppError(
                  `El producto ${producto} ya no se encuentra disponible.`,
                  409
                );
              }
            }

            throw error;
          }
        }

        throw ultimoError ?? new AppError("No se pudo generar el correlativo del pedido.", 500);
      }
    );

    return data;
  }

  async listarBandeja(sucursalId?: string) {
    return pedidoRepository.listarBandeja(sucursalId);
  }

  async listarPorAtencion(atencionId: string) {
    const id = atencionId?.trim();
    if (!id) {
      throw new AppError("La atención es obligatoria.", 400);
    }
    return pedidoRepository.listarPorAtencion(id);
  }

  async listarParaCocina(sucursalId?: string) {
    return pedidoRepository.listarParaCocina(sucursalId);
  }

  async listarParaEntrega(sucursalId?: string) {
    return pedidoRepository.listarParaEntrega(sucursalId);
  }

  async cambiarEstadoCocina(
    pedidoId: string,
    nuevoEstado: string,
    usuarioId?: string,
    sucursalId?: string
  ) {
    const id = pedidoId?.trim();
    const estado = nuevoEstado?.trim() as EstadoOperacion;

    if (!id) {
      throw new AppError("El pedido es obligatorio.", 400);
    }

    if (!["RECIBIDO", "PREPARANDO", "LISTO", "ANULADO"].includes(estado)) {
      throw new AppError(
        "El estado solicitado no es válido para el pedido.",
        400
      );
    }

    try {
      return await pedidoRepository.actualizarEstado(
        id,
        TRANSICIONES_OPERACION[estado],
        usuarioId,
        sucursalId
      );
    } catch (error) {
      manejarErrorEstadoPedido(error);
    }
  }

  async cambiarEstadoEntrega(
    pedidoId: string,
    nuevoEstado: string,
    usuarioId?: string,
    sucursalId?: string
  ) {
    const id = pedidoId?.trim();
    const estado = nuevoEstado?.trim() as "EN_ENTREGA" | "ENTREGADO";
    const mozoId = usuarioId?.trim() || undefined;

    if (!id) {
      throw new AppError("El pedido es obligatorio.", 400);
    }

    if (!["EN_ENTREGA", "ENTREGADO"].includes(estado)) {
      throw new AppError(
        "El estado solicitado no es válido para la entrega.",
        400
      );
    }

    try {
      return await pedidoRepository.actualizarEstado(
        id,
        TRANSICIONES_ENTREGA[estado],
        mozoId,
        sucursalId
      );
    } catch (error) {
      manejarErrorEstadoPedido(error);
    }
  }
}

export const pedidoService = new PedidoService();

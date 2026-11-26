import { TipoComprobante } from "@/app/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { comprobanteRepository } from "@/repositories/comprobante.repository";
import type { CrearNotaVentaDTO } from "@/types/comprobante";

export class ComprobanteService {
  async listarNotasVenta(sucursalId?: string, tipoTexto?: string) {
    const tipoLimpio = tipoTexto?.trim().toUpperCase();
    const tipo =
      tipoLimpio &&
      ["BOLETA", "FACTURA", "NOTA_VENTA"].includes(tipoLimpio)
        ? TipoComprobante[tipoLimpio as keyof typeof TipoComprobante]
        : undefined;

    return comprobanteRepository.listarNotasVenta(sucursalId, tipo);
  }

  async obtenerNotaVenta(id: string, sucursalId?: string) {
    const comprobanteId = id?.trim();

    if (!comprobanteId) {
      throw new AppError(
        "El identificador del comprobante es obligatorio.",
        400
      );
    }

    const nota = await comprobanteRepository.obtenerNotaVenta(
      comprobanteId,
      sucursalId
    );

    if (!nota) {
      throw new AppError("El comprobante no fue encontrado.", 404);
    }

    return nota;
  }

  async crearNotaVenta(
    datos: CrearNotaVentaDTO & {
      sucursalId?: string;
      emitidoPorId?: string;
    }
  ) {
    const atencionId = datos.atencionId?.trim();

    if (!atencionId) {
      throw new AppError("La atención es obligatoria.", 400);
    }

    const clienteDocumento = datos.clienteDocumento?.trim() || undefined;
    const clienteNombre = datos.clienteNombre?.trim() || undefined;
    const clienteDireccion = datos.clienteDireccion?.trim() || undefined;

    if (clienteDocumento && clienteDocumento.length > 20) {
      throw new AppError("El documento del cliente no es válido.", 400);
    }

    if (clienteNombre && clienteNombre.length > 200) {
      throw new AppError("El nombre del cliente es demasiado largo.", 400);
    }

    if (clienteDireccion && clienteDireccion.length > 300) {
      throw new AppError("La dirección del cliente es demasiado larga.", 400);
    }

    try {
      return await comprobanteRepository.crearNotaVenta({
        atencionId,
        sucursalId: datos.sucursalId,
        emitidoPorId: datos.emitidoPorId,
        clienteDocumento,
        clienteNombre,
        clienteDireccion,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "ATENCION_NO_EXISTE") {
          throw new AppError("La atención no existe.", 404);
        }

        if (error.message === "ATENCION_NO_PAGADA") {
          throw new AppError(
            "Solo puedes generar una nota de venta para una atención completamente pagada.",
            409
          );
        }

        if (error.message.startsWith("NOTA_VENTA_YA_EXISTE|")) {
          const numero = error.message.split("|")[1];
          throw new AppError(
            `Esta atención ya tiene la Nota de Venta ${numero}.`,
            409
          );
        }

        if (error.message.includes("Unique constraint")) {
          throw new AppError(
            "No se pudo asignar el correlativo de la Nota de Venta. Intenta nuevamente.",
            409
          );
        }
      }

      throw error;
    }
  }

  async buscarClientePorDocumento(documento: string) {
    const docLimpio = documento?.trim();
    if (!docLimpio || docLimpio.length < 8) {
      return null;
    }

    const comprobante = await prisma.comprobante.findFirst({
      where: {
        clienteDocumento: docLimpio,
        clienteNombre: { not: null },
      },
      orderBy: { fechaEmision: "desc" },
      select: {
        clienteDocumento: true,
        clienteNombre: true,
        clienteDireccion: true,
      },
    });

    if (!comprobante || !comprobante.clienteNombre) {
      return null;
    }

    return {
      documento: comprobante.clienteDocumento,
      nombre: comprobante.clienteNombre,
      direccion: comprobante.clienteDireccion || "",
    };
  }
}

export const comprobanteService = new ComprobanteService();

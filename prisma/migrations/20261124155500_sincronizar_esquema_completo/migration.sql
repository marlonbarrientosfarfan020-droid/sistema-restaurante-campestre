-- CreateEnum
CREATE TYPE "TipoComprobante" AS ENUM ('NOTA_VENTA', 'BOLETA', 'FACTURA');

-- CreateEnum
CREATE TYPE "EstadoAtencion" AS ENUM ('ABIERTA', 'SOLICITO_CUENTA', 'PAGADA', 'CERRADA', 'ANULADA');

-- CreateEnum
CREATE TYPE "EstadoPedido" AS ENUM ('NUEVO', 'RECIBIDO', 'PREPARANDO', 'LISTO', 'EN_ENTREGA', 'ENTREGADO', 'ANULADO', 'PENDIENTE_CONFIRMACION');

-- CreateEnum
CREATE TYPE "EstadoDetallePedido" AS ENUM ('NUEVO', 'PREPARANDO', 'LISTO', 'ENTREGADO', 'ANULADO');

-- CreateEnum
CREATE TYPE "OrigenPedido" AS ENUM ('CLIENTE_QR', 'MOZO', 'CAJA');

-- CreateEnum
CREATE TYPE "MetodoPago" AS ENUM ('EFECTIVO', 'YAPE', 'PLIN', 'TARJETA', 'MIXTO');

-- DropForeignKey
ALTER TABLE "Producto" DROP CONSTRAINT "Producto_categoriaId_fkey";

-- AlterTable
ALTER TABLE "Producto" ADD COLUMN     "controlaStock" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "stockActual" DECIMAL(12,3) NOT NULL DEFAULT 0,
ADD COLUMN     "stockMinimo" DECIMAL(12,3) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Atencion" (
    "id" TEXT NOT NULL,
    "sucursalId" TEXT NOT NULL,
    "mesaId" TEXT NOT NULL,
    "mozoId" TEXT,
    "codigo" TEXT NOT NULL,
    "estado" "EstadoAtencion" NOT NULL DEFAULT 'ABIERTA',
    "cantidadPersonas" INTEGER NOT NULL DEFAULT 1,
    "metodoPagoPrevisto" "MetodoPago",
    "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "descuento" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "observacion" TEXT,
    "fechaApertura" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaSolicitudCuenta" TIMESTAMP(3),
    "fechaPago" TIMESTAMP(3),
    "fechaCierre" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "codigoAccesoMesa" TEXT,
    "tokenAccesoMesa" TEXT,

    CONSTRAINT "Atencion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pedido" (
    "id" TEXT NOT NULL,
    "sucursalId" TEXT NOT NULL,
    "atencionId" TEXT NOT NULL,
    "registradoPorId" TEXT,
    "recibidoPorId" TEXT,
    "entregadoPorId" TEXT,
    "numero" TEXT NOT NULL,
    "origen" "OrigenPedido" NOT NULL,
    "estado" "EstadoPedido" NOT NULL DEFAULT 'NUEVO',
    "observacion" TEXT,
    "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "fechaPedido" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaRecibido" TIMESTAMP(3),
    "fechaPreparacion" TIMESTAMP(3),
    "fechaListo" TIMESTAMP(3),
    "fechaEntrega" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetallePedido" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "cantidad" DECIMAL(10,3) NOT NULL,
    "precioUnitario" DECIMAL(12,2) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "estado" "EstadoDetallePedido" NOT NULL DEFAULT 'NUEVO',
    "observacion" TEXT,
    "fechaPreparacion" TIMESTAMP(3),
    "fechaListo" TIMESTAMP(3),
    "fechaEntrega" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DetallePedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pago" (
    "id" TEXT NOT NULL,
    "sucursalId" TEXT NOT NULL,
    "atencionId" TEXT NOT NULL,
    "metodo" "MetodoPago" NOT NULL,
    "monto" DECIMAL(12,2) NOT NULL,
    "montoRecibido" DECIMAL(12,2),
    "vuelto" DECIMAL(12,2),
    "referencia" TEXT,
    "observacion" TEXT,
    "fechaPago" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pago_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comprobante" (
    "id" TEXT NOT NULL,
    "sucursalId" TEXT NOT NULL,
    "atencionId" TEXT NOT NULL,
    "tipo" "TipoComprobante" NOT NULL,
    "serie" TEXT NOT NULL,
    "correlativo" INTEGER NOT NULL,
    "numero" TEXT NOT NULL,
    "clienteDocumento" TEXT,
    "clienteNombre" TEXT,
    "clienteDireccion" TEXT,
    "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "igv" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "emitido" BOOLEAN NOT NULL DEFAULT true,
    "fechaEmision" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Comprobante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrinterConfig" (
    "id" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL DEFAULT '192.168.1.200',
    "port" INTEGER NOT NULL DEFAULT 9100,
    "paperWidth" TEXT NOT NULL DEFAULT '80mm',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "autoPrint" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrinterConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Atencion_tokenAccesoMesa_key" ON "Atencion"("tokenAccesoMesa");

-- CreateIndex
CREATE INDEX "Atencion_sucursalId_idx" ON "Atencion"("sucursalId");

-- CreateIndex
CREATE INDEX "Atencion_sucursalId_estado_idx" ON "Atencion"("sucursalId", "estado");

-- CreateIndex
CREATE INDEX "Atencion_sucursalId_estado_fechaSolicitudCuenta_idx" ON "Atencion"("sucursalId", "estado", "fechaSolicitudCuenta");

-- CreateIndex
CREATE INDEX "Atencion_mesaId_estado_idx" ON "Atencion"("mesaId", "estado");

-- CreateIndex
CREATE INDEX "Atencion_mozoId_idx" ON "Atencion"("mozoId");

-- CreateIndex
CREATE INDEX "Atencion_fechaApertura_idx" ON "Atencion"("fechaApertura");

-- CreateIndex
CREATE INDEX "Atencion_codigoAccesoMesa_idx" ON "Atencion"("codigoAccesoMesa");

-- CreateIndex
CREATE UNIQUE INDEX "Atencion_sucursalId_codigo_key" ON "Atencion"("sucursalId", "codigo");

-- CreateIndex
CREATE INDEX "Pedido_sucursalId_idx" ON "Pedido"("sucursalId");

-- CreateIndex
CREATE INDEX "Pedido_sucursalId_estado_fechaPedido_idx" ON "Pedido"("sucursalId", "estado", "fechaPedido");

-- CreateIndex
CREATE INDEX "Pedido_estado_fechaPedido_idx" ON "Pedido"("estado", "fechaPedido");

-- CreateIndex
CREATE INDEX "Pedido_atencionId_estado_idx" ON "Pedido"("atencionId", "estado");

-- CreateIndex
CREATE INDEX "Pedido_registradoPorId_idx" ON "Pedido"("registradoPorId");

-- CreateIndex
CREATE INDEX "Pedido_recibidoPorId_idx" ON "Pedido"("recibidoPorId");

-- CreateIndex
CREATE INDEX "Pedido_entregadoPorId_idx" ON "Pedido"("entregadoPorId");

-- CreateIndex
CREATE INDEX "Pedido_fechaPedido_idx" ON "Pedido"("fechaPedido");

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_sucursalId_numero_key" ON "Pedido"("sucursalId", "numero");

-- CreateIndex
CREATE INDEX "DetallePedido_pedidoId_estado_idx" ON "DetallePedido"("pedidoId", "estado");

-- CreateIndex
CREATE INDEX "DetallePedido_productoId_idx" ON "DetallePedido"("productoId");

-- CreateIndex
CREATE INDEX "Pago_sucursalId_idx" ON "Pago"("sucursalId");

-- CreateIndex
CREATE INDEX "Pago_sucursalId_fechaPago_idx" ON "Pago"("sucursalId", "fechaPago");

-- CreateIndex
CREATE INDEX "Pago_atencionId_idx" ON "Pago"("atencionId");

-- CreateIndex
CREATE INDEX "Pago_metodo_idx" ON "Pago"("metodo");

-- CreateIndex
CREATE INDEX "Pago_fechaPago_idx" ON "Pago"("fechaPago");

-- CreateIndex
CREATE INDEX "Comprobante_sucursalId_idx" ON "Comprobante"("sucursalId");

-- CreateIndex
CREATE INDEX "Comprobante_atencionId_idx" ON "Comprobante"("atencionId");

-- CreateIndex
CREATE INDEX "Comprobante_tipo_idx" ON "Comprobante"("tipo");

-- CreateIndex
CREATE INDEX "Comprobante_fechaEmision_idx" ON "Comprobante"("fechaEmision");

-- CreateIndex
CREATE UNIQUE INDEX "Comprobante_sucursalId_tipo_serie_correlativo_key" ON "Comprobante"("sucursalId", "tipo", "serie", "correlativo");

-- CreateIndex
CREATE UNIQUE INDEX "Comprobante_atencionId_tipo_key" ON "Comprobante"("atencionId", "tipo");

-- CreateIndex
CREATE UNIQUE INDEX "PrinterConfig_target_key" ON "PrinterConfig"("target");

-- CreateIndex
CREATE INDEX "PrinterConfig_target_idx" ON "PrinterConfig"("target");

-- CreateIndex
CREATE INDEX "Categoria_sucursalId_idx" ON "Categoria"("sucursalId");

-- CreateIndex
CREATE INDEX "Categoria_nombre_idx" ON "Categoria"("nombre");

-- CreateIndex
CREATE INDEX "Categoria_activa_idx" ON "Categoria"("activa");

-- CreateIndex
CREATE UNIQUE INDEX "Mesa_qrCode_key" ON "Mesa"("qrCode");

-- CreateIndex
CREATE INDEX "Mesa_zonaId_idx" ON "Mesa"("zonaId");

-- CreateIndex
CREATE INDEX "Mesa_zonaId_activa_idx" ON "Mesa"("zonaId", "activa");

-- CreateIndex
CREATE INDEX "Mesa_estado_activa_idx" ON "Mesa"("estado", "activa");

-- CreateIndex
CREATE INDEX "Producto_sucursalId_idx" ON "Producto"("sucursalId");

-- CreateIndex
CREATE INDEX "Producto_categoriaId_idx" ON "Producto"("categoriaId");

-- CreateIndex
CREATE INDEX "Producto_nombre_idx" ON "Producto"("nombre");

-- CreateIndex
CREATE INDEX "Producto_disponible_activo_idx" ON "Producto"("disponible", "activo");

-- CreateIndex
CREATE INDEX "Producto_controlaStock_idx" ON "Producto"("controlaStock");

-- CreateIndex
CREATE INDEX "Producto_sucursalId_categoriaId_activo_disponible_idx" ON "Producto"("sucursalId", "categoriaId", "activo", "disponible");

-- CreateIndex
CREATE INDEX "Sucursal_empresaId_idx" ON "Sucursal"("empresaId");

-- CreateIndex
CREATE INDEX "Usuario_sucursalId_idx" ON "Usuario"("sucursalId");

-- CreateIndex
CREATE INDEX "Usuario_rol_activo_idx" ON "Usuario"("rol", "activo");

-- CreateIndex
CREATE INDEX "Zona_sucursalId_idx" ON "Zona"("sucursalId");

-- CreateIndex
CREATE UNIQUE INDEX "Zona_sucursalId_nombre_key" ON "Zona"("sucursalId", "nombre");

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Atencion" ADD CONSTRAINT "Atencion_mesaId_fkey" FOREIGN KEY ("mesaId") REFERENCES "Mesa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Atencion" ADD CONSTRAINT "Atencion_mozoId_fkey" FOREIGN KEY ("mozoId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Atencion" ADD CONSTRAINT "Atencion_sucursalId_fkey" FOREIGN KEY ("sucursalId") REFERENCES "Sucursal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_atencionId_fkey" FOREIGN KEY ("atencionId") REFERENCES "Atencion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_entregadoPorId_fkey" FOREIGN KEY ("entregadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_recibidoPorId_fkey" FOREIGN KEY ("recibidoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_registradoPorId_fkey" FOREIGN KEY ("registradoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_sucursalId_fkey" FOREIGN KEY ("sucursalId") REFERENCES "Sucursal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetallePedido" ADD CONSTRAINT "DetallePedido_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetallePedido" ADD CONSTRAINT "DetallePedido_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pago" ADD CONSTRAINT "Pago_atencionId_fkey" FOREIGN KEY ("atencionId") REFERENCES "Atencion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pago" ADD CONSTRAINT "Pago_sucursalId_fkey" FOREIGN KEY ("sucursalId") REFERENCES "Sucursal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comprobante" ADD CONSTRAINT "Comprobante_atencionId_fkey" FOREIGN KEY ("atencionId") REFERENCES "Atencion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comprobante" ADD CONSTRAINT "Comprobante_sucursalId_fkey" FOREIGN KEY ("sucursalId") REFERENCES "Sucursal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

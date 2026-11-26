-- Migración aditiva y no destructiva: Apertura/Cierre de Caja (SesionCaja) y trazabilidad de usuario en Pago y Comprobante

DO $$ BEGIN
    CREATE TYPE "EstadoSesionCaja" AS ENUM ('ABIERTA', 'CERRADA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "SesionCaja" (
    "id" TEXT NOT NULL,
    "sucursalId" TEXT NOT NULL,
    "abiertaPorId" TEXT NOT NULL,
    "cerradaPorId" TEXT,
    "estado" "EstadoSesionCaja" NOT NULL DEFAULT 'ABIERTA',
    "montoInicial" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "efectivoEsperado" DECIMAL(12,2),
    "efectivoDeclarado" DECIMAL(12,2),
    "diferencia" DECIMAL(12,2),
    "totalVentas" DECIMAL(12,2),
    "observacion" TEXT,
    "fechaApertura" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaCierre" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SesionCaja_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Pago" ADD COLUMN IF NOT EXISTS "registradoPorId" TEXT;
ALTER TABLE "Pago" ADD COLUMN IF NOT EXISTS "sesionCajaId" TEXT;
ALTER TABLE "Comprobante" ADD COLUMN IF NOT EXISTS "emitidoPorId" TEXT;

CREATE INDEX IF NOT EXISTS "SesionCaja_sucursalId_estado_idx" ON "SesionCaja"("sucursalId", "estado");
CREATE INDEX IF NOT EXISTS "SesionCaja_fechaApertura_idx" ON "SesionCaja"("fechaApertura");
CREATE INDEX IF NOT EXISTS "Pago_registradoPorId_idx" ON "Pago"("registradoPorId");
CREATE INDEX IF NOT EXISTS "Pago_sesionCajaId_idx" ON "Pago"("sesionCajaId");
CREATE INDEX IF NOT EXISTS "Comprobante_emitidoPorId_idx" ON "Comprobante"("emitidoPorId");

ALTER TABLE "SesionCaja"
    ADD CONSTRAINT "SesionCaja_sucursalId_fkey"
    FOREIGN KEY ("sucursalId") REFERENCES "Sucursal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SesionCaja"
    ADD CONSTRAINT "SesionCaja_abiertaPorId_fkey"
    FOREIGN KEY ("abiertaPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SesionCaja"
    ADD CONSTRAINT "SesionCaja_cerradaPorId_fkey"
    FOREIGN KEY ("cerradaPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Pago"
    ADD CONSTRAINT "Pago_registradoPorId_fkey"
    FOREIGN KEY ("registradoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Pago"
    ADD CONSTRAINT "Pago_sesionCajaId_fkey"
    FOREIGN KEY ("sesionCajaId") REFERENCES "SesionCaja"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Comprobante"
    ADD CONSTRAINT "Comprobante_emitidoPorId_fkey"
    FOREIGN KEY ("emitidoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

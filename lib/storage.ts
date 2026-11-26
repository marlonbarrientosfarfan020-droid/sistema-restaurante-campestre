import crypto from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { AppError } from "@/lib/errors";

export type StorageProvider = "local" | "vercel-blob";

export type FormatoImagenPermitido = "jpeg" | "png" | "webp";

export type ResultadoSubidaImagen = {
  url: string;
  pathname: string;
  provider: StorageProvider;
  mimeType: string;
  size: number;
};

export const TAMANO_MAXIMO_IMAGEN_BYTES = 5 * 1024 * 1024; // 5 MB

export const TIPOS_MIME_IMAGEN_PERMITIDOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const MIME_ENTRADA_ACEPTADOS = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const EXTENSIONES_ENTRADA_ACEPTADAS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);

const PUBLIC_ROOT = path.resolve(process.cwd(), "public");
const UPLOADS_ROOT = path.resolve(PUBLIC_ROOT, "uploads");
const PRODUCTOS_UPLOADS_DIR = path.resolve(UPLOADS_ROOT, "productos");
const PRODUCTOS_PUBLIC_PREFIX = "/uploads/productos/";
const NOMBRE_ARCHIVO_SEGURO_REGEX =
  /^[a-z0-9][a-z0-9._-]{0,180}\.(jpg|jpeg|png|webp)$/i;
const SUBCARPETA_SEGURA_REGEX = /^[a-z0-9-]+$/i;

type DescriptorFormato = {
  formato: FormatoImagenPermitido;
  extension: "jpg" | "png" | "webp";
  mimeType: (typeof TIPOS_MIME_IMAGEN_PERMITIDOS)[number];
};

const FORMATOS_POR_KEY: Record<FormatoImagenPermitido, DescriptorFormato> = {
  jpeg: {
    formato: "jpeg",
    extension: "jpg",
    mimeType: "image/jpeg",
  },
  png: {
    formato: "png",
    extension: "png",
    mimeType: "image/png",
  },
  webp: {
    formato: "webp",
    extension: "webp",
    mimeType: "image/webp",
  },
};

export function resolverStorageProvider(): StorageProvider {
  const configurado = process.env.STORAGE_PROVIDER?.trim().toLowerCase();

  if (configurado) {
    if (configurado === "local" || configurado === "vercel-blob") {
      return configurado;
    }

    throw new AppError(
      "El proveedor de almacenamiento configurado no es válido.",
      500
    );
  }

  const enVercel = Boolean(process.env.VERCEL);
  const tieneCredencialBlob = Boolean(
    process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
      process.env.VERCEL_OIDC_TOKEN?.trim()
  );

  // Local development and non-Vercel Node hosts store images locally under public/uploads/.
  if (enVercel || (process.env.NODE_ENV === "production" && tieneCredencialBlob)) {
    return "vercel-blob";
  }

  return "local";
}

export function detectarFormatoImagenPorBytes(
  buffer: Buffer
): DescriptorFormato | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return FORMATOS_POR_KEY.jpeg;
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return FORMATOS_POR_KEY.png;
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return FORMATOS_POR_KEY.webp;
  }

  return null;
}

export function obtenerMimeTypePorNombre(filename: string): string | null {
  const ext = path.extname(filename).toLowerCase();

  if (ext === ".jpg" || ext === ".jpeg") {
    return "image/jpeg";
  }

  if (ext === ".png") {
    return "image/png";
  }

  if (ext === ".webp") {
    return "image/webp";
  }

  return null;
}

function sanitizarSlugBase(nombreOriginal: string): string {
  const soloNombre = path.basename(
    nombreOriginal || "producto",
    path.extname(nombreOriginal || "")
  );

  const normalizado = soloNombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

  return normalizado || "producto";
}

function validarNombreExtensionEntrada(file: File): void {
  const mime = file.type.trim().toLowerCase();

  if (mime && mime !== "application/octet-stream" && !MIME_ENTRADA_ACEPTADOS.has(mime)) {
    throw new AppError(
      "Formato de imagen no permitido. Solo se aceptan archivos JPG, PNG o WEBP.",
      400
    );
  }

  const ext = path.extname(file.name || "").trim().toLowerCase();

  if (ext && !EXTENSIONES_ENTRADA_ACEPTADAS.has(ext)) {
    throw new AppError(
      "Extensión de archivo no permitida. Solo se aceptan imágenes JPG, PNG o WEBP.",
      400
    );
  }
}

export function validarNombreArchivoSeguro(filename: string): boolean {
  if (!filename || typeof filename !== "string") {
    return false;
  }

  if (
    filename.includes("..") ||
    filename.includes("/") ||
    filename.includes("\\") ||
    filename.includes("\0")
  ) {
    return false;
  }

  return (
    path.basename(filename) === filename &&
    NOMBRE_ARCHIVO_SEGURO_REGEX.test(filename)
  );
}

export function resolverRutaArchivoProductoPorNombre(
  filename: string
): string | null {
  if (!validarNombreArchivoSeguro(filename)) {
    return null;
  }

  const rutaResuelta = path.resolve(PRODUCTOS_UPLOADS_DIR, filename);
  const prefix = PRODUCTOS_UPLOADS_DIR + path.sep;

  if (!rutaResuelta.startsWith(prefix)) {
    return null;
  }

  return rutaResuelta;
}

export function resolverRutaArchivoProductoPorUrl(
  imagenUrl?: string | null
): string | null {
  if (!imagenUrl || typeof imagenUrl !== "string") {
    return null;
  }

  const limpia = imagenUrl.trim();

  if (!limpia.startsWith(PRODUCTOS_PUBLIC_PREFIX)) {
    return null;
  }

  const filename = limpia.slice(PRODUCTOS_PUBLIC_PREFIX.length);

  return resolverRutaArchivoProductoPorNombre(filename);
}

export function sanitizarImagenUrlProducto(
  imagenUrl?: string | null
): string | null | undefined {
  if (imagenUrl === undefined) {
    return undefined;
  }

  if (imagenUrl === null) {
    return null;
  }

  const limpia = imagenUrl.trim();

  if (!limpia) {
    return null;
  }

  if (limpia.startsWith("/")) {
    if (!resolverRutaArchivoProductoPorUrl(limpia)) {
      throw new AppError(
        "La ruta local de la imagen del producto no es válida.",
        400
      );
    }

    return limpia;
  }

  try {
    const parsed = new URL(limpia);

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new AppError(
        "La URL de la imagen del producto no tiene un protocolo permitido.",
        400
      );
    }

    return limpia;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      "La URL de la imagen del producto no es válida.",
      400
    );
  }
}

export async function eliminarImagenLocalSiExiste(
  imagenUrl?: string | null
): Promise<boolean> {
  const ruta = resolverRutaArchivoProductoPorUrl(imagenUrl);

  if (!ruta) {
    return false;
  }

  try {
    await unlink(ruta);
    return true;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return false;
    }

    console.error("No se pudo eliminar la imagen local anterior:", error);
    return false;
  }
}

async function guardarEnDiscoLocal(
  subcarpeta: string,
  nombreArchivo: string,
  buffer: Buffer,
  descriptor: DescriptorFormato
): Promise<ResultadoSubidaImagen> {
  if (!SUBCARPETA_SEGURA_REGEX.test(subcarpeta)) {
    throw new AppError("Carpeta de destino no válida.", 400);
  }

  if (!validarNombreArchivoSeguro(nombreArchivo)) {
    throw new AppError("Nombre de archivo generado no válido.", 500);
  }

  const carpetaDestino = path.resolve(UPLOADS_ROOT, subcarpeta);
  const rutaDestino = path.resolve(carpetaDestino, nombreArchivo);

  if (
    !carpetaDestino.startsWith(UPLOADS_ROOT + path.sep) ||
    !rutaDestino.startsWith(carpetaDestino + path.sep)
  ) {
    throw new AppError("Ruta de almacenamiento no permitida.", 400);
  }

  try {
    await mkdir(carpetaDestino, { recursive: true });
    await writeFile(rutaDestino, buffer, { flag: "wx" });
  } catch (error) {
    console.error("Error escribiendo imagen local:", error);
    throw new AppError(
      "No se pudo guardar la imagen en el almacenamiento local del servidor.",
      500
    );
  }

  const pathname = `/${path.posix.join("uploads", subcarpeta, nombreArchivo)}`;

  return {
    url: pathname,
    pathname,
    provider: "local",
    mimeType: descriptor.mimeType,
    size: buffer.byteLength,
  };
}

async function guardarEnVercelBlob(
  subcarpeta: string,
  nombreArchivo: string,
  buffer: Buffer,
  descriptor: DescriptorFormato
): Promise<ResultadoSubidaImagen> {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  const oidcToken = process.env.VERCEL_OIDC_TOKEN?.trim();

  if (!token && !oidcToken) {
    console.error(
      "STORAGE_PROVIDER=vercel-blob activo sin credenciales de Vercel Blob configuradas en el servidor."
    );
    throw new AppError(
      "El almacenamiento en la nube no está disponible en este entorno.",
      500
    );
  }

  const pathname = path.posix.join(subcarpeta, nombreArchivo);

  try {
    const blob = await put(pathname, buffer, {
      access: "public",
      addRandomSuffix: false,
      contentType: descriptor.mimeType,
      ...(token ? { token } : {}),
    });

    return {
      url: blob.url,
      pathname: blob.pathname,
      provider: "vercel-blob",
      mimeType: descriptor.mimeType,
      size: buffer.byteLength,
    };
  } catch (error) {
    console.error("Error subiendo imagen a Vercel Blob:", error);
    throw new AppError(
      "No se pudo subir la imagen al almacenamiento en la nube.",
      500
    );
  }
}

export async function subirImagenProducto(
  file: File,
  options?: { subcarpeta?: string }
): Promise<ResultadoSubidaImagen> {
  if (!(file instanceof File)) {
    throw new AppError("Debes enviar una imagen válida.", 400);
  }

  if (file.size <= 0) {
    throw new AppError("El archivo de imagen está vacío.", 400);
  }

  if (file.size > TAMANO_MAXIMO_IMAGEN_BYTES) {
    throw new AppError("La imagen no puede superar los 5 MB.", 413);
  }

  validarNombreExtensionEntrada(file);

  const buffer = Buffer.from(await file.arrayBuffer());

  if (buffer.byteLength <= 0) {
    throw new AppError("El archivo de imagen está vacío.", 400);
  }

  if (buffer.byteLength > TAMANO_MAXIMO_IMAGEN_BYTES) {
    throw new AppError("La imagen no puede superar los 5 MB.", 413);
  }

  const descriptor = detectarFormatoImagenPorBytes(buffer);

  if (!descriptor) {
    throw new AppError(
      "El contenido del archivo no corresponde a una imagen JPG, PNG o WEBP válida.",
      400
    );
  }

  const subcarpeta = options?.subcarpeta ?? "productos";
  const slug = sanitizarSlugBase(file.name);
  const nombreArchivo = `${crypto.randomUUID()}-${slug}.${descriptor.extension}`;
  const provider = resolverStorageProvider();

  if (provider === "vercel-blob") {
    return guardarEnVercelBlob(subcarpeta, nombreArchivo, buffer, descriptor);
  }

  return guardarEnDiscoLocal(subcarpeta, nombreArchivo, buffer, descriptor);
}

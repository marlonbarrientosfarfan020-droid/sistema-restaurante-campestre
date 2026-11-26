"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Edit3,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Users,
  Power,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { PosPageHeader } from "@/components/ui/PosPageHeader";
import { PosBottomNav } from "@/components/ui/PosBottomNav";
import {
  useEffect,
  useMemo,
  useState,
} from "react";

type Mesa = {
  id: string;
  numero: number;
  nombre: string;
  capacidad: number;
  qrCode: string;
  estado: string;
  activa: boolean;
  zona: {
    id: string;
    nombre: string;
  };
};

type Zona = {
  id: string;
  nombre: string;
};

type ApiResponse = {
  success: boolean;
  message: string;
  data?: {
    mesas: Mesa[];
    zonas: Zona[];
  };
};

const estadoTexto: Record<
  string,
  string
> = {
  LIBRE: "Libre",
  OCUPADA: "Ocupada",
  RESERVADA: "Reservada",
  CUENTA_SOLICITADA:
    "Cuenta solicitada",
};

function claseEstado(
  estado: string
) {
  switch (estado) {
    case "LIBRE":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";

    case "OCUPADA":
      return "bg-orange-50 text-orange-700 border-orange-200";

    case "RESERVADA":
      return "bg-blue-50 text-blue-700 border-blue-200";

    case "CUENTA_SOLICITADA":
      return "bg-purple-50 text-purple-700 border-purple-200";

    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
}

export default function AdministrarMesasPage() {
  const [mesas, setMesas] =
    useState<Mesa[]>([]);

  const [zonas, setZonas] =
    useState<Zona[]>([]);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  const [busqueda, setBusqueda] =
    useState("");

  const [zonaFiltro, setZonaFiltro] =
    useState("TODAS");

  const [modalAbierto, setModalAbierto] =
    useState(false);

  const [editando, setEditando] =
    useState<Mesa | null>(null);

  const [guardando, setGuardando] =
    useState(false);

  const [mensaje, setMensaje] =
    useState("");

  const [form, setForm] = useState({
    numero: "",
    nombre: "",
    capacidad: "4",
    zonaId: "",
  });

  async function cargarMesas() {
    try {
      setCargando(true);
      setError("");

      const respuesta =
        await fetch(
          "/api/mesas/administracion",
          {
            method: "GET",
            cache: "no-store",
          }
        );

      const resultado =
        (await respuesta.json()) as ApiResponse;

      if (!respuesta.ok || !resultado.success) {
        throw new Error(
          resultado.message ||
            "No se pudieron cargar las mesas."
        );
      }

      setMesas(
        resultado.data?.mesas ?? []
      );

      setZonas(
        resultado.data?.zonas ?? []
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las mesas."
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarMesas();
  }, []);

  const mesasFiltradas =
    useMemo(() => {
      const texto =
        busqueda
          .trim()
          .toLowerCase();

      return mesas.filter(
        (mesa) => {
          const coincideTexto =
            !texto ||
            mesa.nombre
              .toLowerCase()
              .includes(texto) ||
            String(
              mesa.numero
            ).includes(texto);

          const coincideZona =
            zonaFiltro === "TODAS" ||
            mesa.zona.id ===
              zonaFiltro;

          return (
            coincideTexto &&
            coincideZona
          );
        }
      );
    },
    [
      mesas,
      busqueda,
      zonaFiltro,
    ]);

  const totalMesas =
    mesas.length;

  const mesasActivas =
    mesas.filter(
      (mesa) => mesa.activa
    ).length;

  const mesasLibres =
    mesas.filter(
      (mesa) =>
        mesa.activa &&
        mesa.estado === "LIBRE"
    ).length;

  const mesasOcupadas =
    mesas.filter(
      (mesa) =>
        mesa.activa &&
        mesa.estado !== "LIBRE"
    ).length;

  function abrirCrear() {
    setEditando(null);

    setForm({
      numero: "",
      nombre: "",
      capacidad: "4",
      zonaId:
        zonas[0]?.id ?? "",
    });

    setModalAbierto(true);
    setMensaje("");
  }

  function abrirEditar(
    mesa: Mesa
  ) {
    setEditando(mesa);

    setForm({
      numero: String(
        mesa.numero
      ),
      nombre: mesa.nombre,
      capacidad: String(
        mesa.capacidad
      ),
      zonaId: mesa.zona.id,
    });

    setModalAbierto(true);
    setMensaje("");
  }

  function cerrarModal() {
    if (guardando) {
      return;
    }

    setModalAbierto(false);
    setEditando(null);
  }

  async function guardarMesa(
    event: React.FormEvent
  ) {
    event.preventDefault();

    if (!form.zonaId) {
      setMensaje(
        "Selecciona una zona."
      );
      return;
    }

    const numero =
      Number(form.numero);

    const capacidad =
      Number(form.capacidad);

    if (
      !Number.isInteger(numero) ||
      numero <= 0
    ) {
      setMensaje(
        "Ingresa un número de mesa válido."
      );
      return;
    }

    if (
      !Number.isInteger(capacidad) ||
      capacidad <= 0
    ) {
      setMensaje(
        "Ingresa una capacidad válida."
      );
      return;
    }

    try {
      setGuardando(true);
      setMensaje("");

      const url =
        editando
          ? `/api/mesas/administracion/${editando.id}`
          : "/api/mesas/administracion";

      const respuesta =
        await fetch(url, {
          method: editando
            ? "PATCH"
            : "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            numero,
            nombre:
              form.nombre.trim(),
            capacidad,
            zonaId:
              form.zonaId,
          }),
        });

      const resultado =
        await respuesta.json();

      if (
        !respuesta.ok ||
        !resultado.success
      ) {
        throw new Error(
          resultado.message ||
            "No se pudo guardar la mesa."
        );
      }

      setModalAbierto(false);
      setEditando(null);

      await cargarMesas();

      setMensaje(
        editando
          ? "Mesa actualizada correctamente."
          : "Mesa creada correctamente."
      );
    } catch (err) {
      setMensaje(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la mesa."
      );
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(
    mesa: Mesa
  ) {
    const accion =
      mesa.activa
        ? "desactivar"
        : "activar";

    const confirmado =
      window.confirm(
        mesa.activa
          ? `¿Deseas desactivar ${mesa.nombre}?`
          : `¿Deseas activar ${mesa.nombre}?`
      );

    if (!confirmado) {
      return;
    }

    try {
      const respuesta =
        await fetch(
          `/api/mesas/administracion/${mesa.id}`,
          {
            method: "DELETE",
          }
        );

      const resultado =
        await respuesta.json();

      if (
        !respuesta.ok ||
        !resultado.success
      ) {
        throw new Error(
          resultado.message ||
            `No se pudo ${accion} la mesa.`
        );
      }

      await cargarMesas();

      setMensaje(
        resultado.message
      );
    } catch (err) {
      setMensaje(
        err instanceof Error
          ? err.message
          : `No se pudo ${accion} la mesa.`
      );
    }
  }

  function mostrarQR(
    mesa: Mesa
  ) {
    const url =
      `${window.location.origin}/mesas/${mesa.qrCode}`;

    window.prompt(
      `QR de ${mesa.nombre}. Copia este enlace:`,
      url
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-16">
      <div className="space-y-5">
        {/* ENCABEZADO */}
        <PosPageHeader
          title="Administración de Mesas"
          subtitle="Crea, modifica y organiza las mesas, zonas y capacidades del restaurante."
          icon={<UtensilsCrossed size={24} />}
          backHref="/dashboard/mesas"
          backLabel="Volver a mesas"
          onRefresh={cargarMesas}
          refreshing={cargando}
          actions={
            <button
              type="button"
              onClick={abrirCrear}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-[#F97316]/25 transition hover:bg-[#EA580C] active:scale-95 cursor-pointer"
            >
              <Plus size={16} />
              <span>Nueva mesa</span>
            </button>
          }
        />

        {/* ESTADÍSTICAS */}
        <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Total mesas
            </p>
            <p className="mt-2 text-3xl font-black text-[#0F2744]">
              {totalMesas}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              Activas
            </p>
            <p className="mt-2 text-3xl font-black text-emerald-700">
              {mesasActivas}
            </p>
          </div>

          <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-4 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wide text-sky-700">
              Libres
            </p>
            <p className="mt-2 text-3xl font-black text-sky-700">
              {mesasLibres}
            </p>
          </div>

          <div className="rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] p-4 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-wide text-[#C2410C]">
              Ocupadas
            </p>
            <p className="mt-2 text-3xl font-black text-[#C2410C]">
              {mesasOcupadas}
            </p>
          </div>

        </section>

        {/* FILTROS */}
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="grid gap-3 lg:grid-cols-[1fr_240px_auto]">

            <div className="relative">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={busqueda}
                onChange={(event) =>
                  setBusqueda(
                    event.target.value
                  )
                }
                placeholder="Buscar mesa..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-3 pl-11 pr-4 text-sm font-semibold text-[#0F2744] outline-none transition focus:border-[#0F2744] focus:bg-white"
              />
            </div>

            <select
              value={zonaFiltro}
              onChange={(event) =>
                setZonaFiltro(
                  event.target.value
                )
              }
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm font-bold text-[#0F2744] outline-none focus:border-[#0F2744]"
            >
              <option value="TODAS">
                Todas las zonas
              </option>

              {zonas.map(
                (zona) => (
                  <option
                    key={zona.id}
                    value={zona.id}
                  >
                    {zona.nombre}
                  </option>
                )
              )}
            </select>

            <button
              type="button"
              onClick={cargarMesas}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2744] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#17365D] cursor-pointer"
            >
              <RefreshCw
                size={17}
              />
              Actualizar
            </button>

          </div>
        </section>

        {/* MENSAJE */}
        {mensaje && (
          <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-bold text-sky-800">
            {mensaje}
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
            {error}
          </div>
        )}

        {/* CARGANDO */}
        {cargando ? (
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-2xs">
            <RefreshCw
              className="mx-auto animate-spin text-[#F97316]"
              size={32}
            />

            <p className="mt-3 font-bold text-slate-600">
              Cargando mesas...
            </p>
          </section>
        ) : mesasFiltradas.length === 0 ? (
          <section className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <UtensilsCrossed
              className="mx-auto text-slate-300"
              size={42}
            />

            <h2 className="mt-4 text-xl font-black text-[#0F2744]">
              No encontramos mesas
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Prueba otro filtro o crea una nueva mesa.
            </p>
          </section>
        ) : (
          /* MESAS */
          <section className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

            {mesasFiltradas.map(
              (mesa) => (
                <article
                  key={mesa.id}
                  className={`overflow-hidden rounded-2xl border bg-white shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md ${
                    mesa.activa
                      ? "border-slate-200"
                      : "border-rose-200 opacity-75"
                  }`}
                >

                  <div className="p-5">

                    <div className="flex items-start justify-between gap-3">

                      <div className="flex items-center gap-3">

                        <div className="flex h-13 w-13 items-center justify-center rounded-xl bg-[#0F2744] text-xl font-black text-white shadow-xs">
                          {String(
                            mesa.numero
                          ).padStart(
                            2,
                            "0"
                          )}
                        </div>

                        <div>
                          <h2 className="font-black text-[#0F2744]">
                            {mesa.nombre}
                          </h2>

                          <p className="mt-0.5 text-xs font-semibold text-slate-500">
                            {mesa.zona.nombre}
                          </p>
                        </div>

                      </div>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-black ${
                          mesa.activa
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-rose-200 bg-rose-50 text-rose-700"
                        }`}
                      >
                        {mesa.activa
                          ? "ACTIVA"
                          : "INACTIVA"}
                      </span>

                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">

                      <div className="rounded-xl bg-[#F4F7FB] border border-slate-100 p-3">
                        <div className="flex items-center gap-2 text-slate-500">
                          <Users
                            size={16}
                          />

                          <span className="text-xs font-bold">
                            Capacidad
                          </span>
                        </div>

                        <p className="mt-1 text-base font-black text-[#0F2744]">
                          {mesa.capacidad}
                          {" "}
                          personas
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#F4F7FB] border border-slate-100 p-3">
                        <p className="text-xs font-bold text-slate-500">
                          Estado
                        </p>

                        <span
                          className={`mt-2 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-black ${claseEstado(
                            mesa.estado
                          )}`}
                        >
                          {estadoTexto[
                            mesa.estado
                          ] ??
                            mesa.estado}
                        </span>
                      </div>

                    </div>

                    <div className="mt-3 rounded-xl border border-slate-100 bg-[#F8FAFC] px-3 py-2">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Código QR
                      </p>

                      <p className="mt-1 truncate text-xs font-bold font-mono text-slate-600">
                        {mesa.qrCode}
                      </p>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2">

                      <button
                        type="button"
                        onClick={() =>
                          abrirEditar(
                            mesa
                          )
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-extrabold text-[#0F2744] transition hover:bg-slate-200 cursor-pointer"
                      >
                        <Edit3
                          size={15}
                        />
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          mostrarQR(
                            mesa
                          )
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] px-3 py-2.5 text-xs font-extrabold text-[#C2410C] transition hover:bg-[#FFEDD5] cursor-pointer"
                      >
                        <QrCode
                          size={15}
                        />
                        QR
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          cambiarEstado(
                            mesa
                          )
                        }
                        className={`inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-xs font-extrabold transition cursor-pointer ${
                          mesa.activa
                            ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        <Power
                          size={15}
                        />
                        {mesa.activa
                          ? "Off"
                          : "On"}
                      </button>

                    </div>

                  </div>

                </article>
              )
            )}

          </section>
        )}

      </div>

      {/* MODAL */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0A1A30]/70 p-0 backdrop-blur-sm sm:items-center sm:p-5">

          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl border border-slate-200 sm:max-w-xl sm:rounded-3xl">

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-[#0F2744] text-white px-5 py-4">

              <div>
                <p className="text-xs font-black uppercase tracking-wider text-[#FDBA74]">
                  {editando
                    ? "Editar mesa"
                    : "Nueva mesa"}
                </p>

                <h2 className="text-xl font-black text-white">
                  {editando
                    ? editando.nombre
                    : "Crear mesa"}
                </h2>
              </div>

              <button
                type="button"
                onClick={
                  cerrarModal
                }
                className="rounded-xl bg-white/10 p-2 text-slate-200 hover:bg-white/20 cursor-pointer"
              >
                <X size={20} />
              </button>

            </div>

            <form
              onSubmit={
                guardarMesa
              }
              className="space-y-5 p-5"
            >

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                  <label className="text-sm font-black text-slate-700">
                    Número de mesa
                  </label>

                  <input
                    type="number"
                    min="1"
                    value={
                      form.numero
                    }
                    onChange={(
                      event
                    ) =>
                      setForm(
                        (
                          actual
                        ) => ({
                          ...actual,
                          numero:
                            event
                              .target
                              .value,
                        })
                      )
                    }
                    placeholder="Ej. 15"
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-bold outline-none focus:border-amber-400 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-sm font-black text-slate-700">
                    Capacidad
                  </label>

                  <input
                    type="number"
                    min="1"
                    value={
                      form.capacidad
                    }
                    onChange={(
                      event
                    ) =>
                      setForm(
                        (
                          actual
                        ) => ({
                          ...actual,
                          capacidad:
                            event
                              .target
                              .value,
                        })
                      )
                    }
                    placeholder="Ej. 6"
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-bold outline-none focus:border-amber-400 focus:bg-white"
                  />

                  <p className="mt-1 text-xs text-slate-400">
                    Puede ser 2, 4, 5, 6, 8, 10...
                  </p>
                </div>

              </div>

              <div>
                <label className="text-sm font-black text-slate-700">
                  Nombre de la mesa
                </label>

                <input
                  value={
                    form.nombre
                  }
                  onChange={(
                    event
                  ) =>
                    setForm(
                      (
                        actual
                      ) => ({
                        ...actual,
                        nombre:
                          event
                            .target
                            .value,
                      })
                    )
                  }
                  placeholder="Ej. Mesa 15"
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-bold outline-none focus:border-amber-400 focus:bg-white"
                />

                <p className="mt-1 text-xs text-slate-400">
                  Si lo dejas vacío se generará automáticamente.
                </p>
              </div>

              <div>
                <label className="text-sm font-black text-slate-700">
                  Zona
                </label>

                <select
                  value={
                    form.zonaId
                  }
                  onChange={(
                    event
                  ) =>
                    setForm(
                      (
                        actual
                      ) => ({
                        ...actual,
                        zonaId:
                          event
                            .target
                            .value,
                      })
                    )
                  }
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-bold outline-none focus:border-amber-400 focus:bg-white"
                >
                  <option value="">
                    Selecciona una zona
                  </option>

                  {zonas.map(
                    (zona) => (
                      <option
                        key={
                          zona.id
                        }
                        value={
                          zona.id
                        }
                      >
                        {zona.nombre}
                      </option>
                    )
                  )}
                </select>
              </div>

              {mensaje && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                  {mensaje}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={
                    cerrarModal
                  }
                  disabled={
                    guardando
                  }
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-5 py-3 font-extrabold text-[#0F2744] hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={
                    guardando
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-6 py-3 font-black text-white shadow-md shadow-[#F97316]/25 hover:bg-[#EA580C] disabled:opacity-50 cursor-pointer"
                >
                  {guardando ? (
                    <>
                      <RefreshCw
                        size={18}
                        className="animate-spin"
                      />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <Plus
                        size={18}
                      />
                      {editando
                        ? "Guardar cambios"
                        : "Crear mesa"}
                    </>
                  )}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
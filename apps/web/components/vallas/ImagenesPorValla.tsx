"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Image as ImagenIcono, Link2, Unlink } from "lucide-react";
import { CardColapsable } from "@/components/demo/ui/CardColapsable";
import { useFunciones } from "@/components/demo/shell/FuncionesContext";
import { usePuede } from "@/components/demo/shell/SesionContext";
import { useIdioma } from "@/lib/i18n/contexto";

// ============================================================================
//  QUÉ IMAGEN VA EN CADA VALLA (dueño, 26/11) · la tarjeta de la ficha de la
//  campaña. Fase 3 de la venta por valla.
// ----------------------------------------------------------------------------
//  «Si se compra el sitio completo, poner qué imágenes van en cada sitio»:
//  por cada reserva de un sitio de vallas, sus vallas en el orden de la pared
//  y un selector con los creativos de la campaña. Un grupo de UNA SOLA IMAGEN
//  es un solo renglón: su imagen va en todas sus vallas (lo hace el servidor).
//
//  Detrás de `VALLAS=1`: apagada, ni pide nada ni se pinta. Tampoco se pinta
//  si ninguna reserva sabe sus vallas (campañas de antes, o de pantallas).
//
//  VALLAS-CORTE (dueño, 30/11) · «una imagen dividida en varios cuadros por
//  las vallas rentadas». Las vallas van en el orden de la PARED (lo manda el
//  servidor) y entre dos seguidas que se pueden juntar hay un botón «Una sola
//  imagen con…»: desde ahí son un renglón con una imagen que las cruza, y
//  «Separar» las devuelve a una imagen cada una. Cómo se corta esa imagen lo
//  ve la imprenta en su orden (`PiezasImpresion`).
// ============================================================================

type Valla = {
  vallaId: string;
  numero: string;
  grupoId: string | null;
  grupoNumero: string | null;
  grupoModo: "una_imagen" | "separadas" | null;
  creatividadId: string | null;
  imagenTramo: number | null;
  juntableConSiguiente: boolean;
};
type Datos = {
  reservas: {
    reservaId: string;
    sitioId: string;
    sitioNombre: string;
    vallas: Valla[];
  }[];
  creativos: { id: string; nombre: string; estatus: string }[];
};

const API = "/spaces-dooh/api/campanas";

async function pedir(
  ruta: string,
  init?: { method: string; body: unknown },
): Promise<Datos> {
  const r = await fetch(`${API}${ruta}`, {
    method: init?.method ?? "GET",
    headers: init ? { "Content-Type": "application/json" } : undefined,
    body: init ? JSON.stringify(init.body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "No se pudo");
  return d as Datos;
}

/** Lo que se le pone imagen: un grupo de una sola imagen entero, un tramo que juntó la campaña, o una valla. */
type Unidad = {
  clave: string;
  vallaId: string;
  etiqueta: string;
  creatividadId: string | null;
  grupo: boolean;
  /** Número de tramo, si la campaña juntó estas vallas. */
  tramo: number | null;
  /** La última valla de la unidad (para «juntar con la siguiente»). */
  ultima: Valla;
};

function unidadesDe(
  vallas: Valla[],
  t: ReturnType<typeof useIdioma>["t"],
): Unidad[] {
  const out: Unidad[] = [];
  const vistos = new Set<string>();
  for (const v of vallas) {
    if (v.imagenTramo != null) {
      const clave = `t-${v.imagenTramo}`;
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      const miembros = vallas.filter((x) => x.imagenTramo === v.imagenTramo);
      out.push({
        clave,
        vallaId: v.vallaId,
        etiqueta: t("vallas.campana.tramo", {
          vallas: miembros.map((m) => m.numero).join(", "),
        }),
        creatividadId: miembros[0].creatividadId,
        grupo: false,
        tramo: v.imagenTramo,
        ultima: miembros[miembros.length - 1],
      });
    } else if (v.grupoId && v.grupoModo === "una_imagen") {
      if (vistos.has(v.grupoId)) continue;
      vistos.add(v.grupoId);
      const miembros = vallas.filter((x) => x.grupoId === v.grupoId);
      out.push({
        clave: `g-${v.grupoId}`,
        vallaId: v.vallaId,
        etiqueta: t("vallas.campana.grupo", {
          grupo: v.grupoNumero ?? "",
          vallas: miembros.map((m) => m.numero).join(", "),
        }),
        // Si por algo no coinciden, se enseña la primera; guardar las iguala.
        creatividadId: miembros[0].creatividadId,
        grupo: true,
        tramo: null,
        ultima: miembros[miembros.length - 1],
      });
    } else {
      out.push({
        clave: v.vallaId,
        vallaId: v.vallaId,
        etiqueta: v.numero,
        creatividadId: v.creatividadId,
        grupo: false,
        tramo: null,
        ultima: v,
      });
    }
  }
  return out;
}

export function ImagenesPorValla({ campanaId }: { campanaId: string }) {
  const { t } = useIdioma();
  const { vallas: encendida } = useFunciones();
  const puede = usePuede("comercial", "crear");
  const [datos, setDatos] = useState<Datos | null>(null);
  const [guardando, setGuardando] = useState<string | null>(null);

  useEffect(() => {
    if (!encendida) return;
    let vivo = true;
    pedir(`/${campanaId}/vallas/`)
      .then((d) => vivo && setDatos(d))
      .catch(() => {
        /* Sin datos no hay nada que asignar: la tarjeta no se pinta. */
      });
    return () => {
      vivo = false;
    };
  }, [encendida, campanaId]);

  if (!encendida || !datos || datos.reservas.length === 0) return null;

  async function asignar(
    reservaId: string,
    u: Unidad,
    creatividadId: string | null,
  ) {
    setGuardando(`${reservaId}:${u.clave}`);
    try {
      setDatos(
        await pedir(`/${campanaId}/vallas/`, {
          method: "PUT",
          body: { reservaId, vallaId: u.vallaId, creatividadId },
        }),
      );
      toast.success(t("vallas.campana.guardada", { valla: u.etiqueta }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("vallas.error.guardar"));
    }
    setGuardando(null);
  }

  async function juntarOSeparar(
    reservaId: string,
    cuerpo: { juntar: string[] } | { separar: number },
    aviso: string,
    clave: string,
  ) {
    setGuardando(`${reservaId}:${clave}`);
    try {
      setDatos(
        await pedir(`/${campanaId}/vallas/`, {
          method: "PUT",
          body: { reservaId, ...cuerpo },
        }),
      );
      toast.success(aviso);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("vallas.error.guardar"));
    }
    setGuardando(null);
  }

  const sinImagen = datos.reservas.reduce(
    (n, r) =>
      n + unidadesDe(r.vallas, t).filter((u) => !u.creatividadId).length,
    0,
  );

  return (
    <CardColapsable
      id={`campana.${campanaId}.vallas`}
      titulo={t("vallas.campana.titulo")}
      icono={<ImagenIcono className="h-4 w-4 text-muted" />}
      resumen={
        <span className="text-[12px] text-muted">
          {sinImagen
            ? t("vallas.campana.faltan", { n: sinImagen })
            : t("vallas.campana.completas")}
        </span>
      }
    >
      {datos.creativos.length === 0 && (
        <p className="mb-3 text-[12px] text-muted">
          {t("vallas.campana.sin-creativos")}
        </p>
      )}
      <div className="space-y-4">
        {datos.reservas.map((r) => (
          <div key={r.reservaId}>
            <h4 className="mb-1.5 text-[13px] font-medium text-ink">
              {t("vallas.plano.sitio", { nombre: r.sitioNombre })}
            </h4>
            <ul className="m-0 list-none divide-y divide-border p-0">
              {unidadesDe(r.vallas, t).map((u, i, todas) => {
                const sig = todas[i + 1];
                // Entre esta unidad y la siguiente: ¿se pueden juntar? Las dos
                // vallas que se tocan tienen que estar seguidas en la pared y
                // ninguna en un grupo de una sola imagen (lo dice el servidor).
                const juntable =
                  !!sig &&
                  !u.grupo &&
                  !sig.grupo &&
                  u.ultima.juntableConSiguiente;
                const sigPrimera = sig
                  ? r.vallas.find((v) => v.vallaId === sig.vallaId)
                  : undefined;
                return (
                  <li key={u.clave} className="py-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <span className="demo-num text-[12px] text-ink">
                          {u.etiqueta}
                        </span>
                        {u.tramo != null && puede && (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 text-[11px] text-info hover:underline disabled:opacity-60 min-h-[44px] fino:min-h-0"
                            disabled={guardando === `${r.reservaId}:${u.clave}`}
                            onClick={() =>
                              void juntarOSeparar(
                                r.reservaId,
                                { separar: u.tramo! },
                                t("vallas.campana.separadas"),
                                u.clave,
                              )
                            }
                          >
                            <Unlink className="h-3 w-3" aria-hidden />
                            {t("vallas.campana.separar")}
                          </button>
                        )}
                      </span>
                      <select
                        className="h-8 min-w-[12rem] rounded border border-border-strong bg-surface px-2 text-[12px] text-ink disabled:opacity-60"
                        value={u.creatividadId ?? ""}
                        disabled={
                          !puede || guardando === `${r.reservaId}:${u.clave}`
                        }
                        aria-label={t("vallas.campana.imagen-de", {
                          valla: u.etiqueta,
                        })}
                        onChange={(e) =>
                          void asignar(r.reservaId, u, e.target.value || null)
                        }
                      >
                        <option value="">
                          {t("vallas.campana.sin-imagen")}
                        </option>
                        {datos.creativos.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre}
                            {c.estatus === "PENDIENTE"
                              ? ` · ${t("vallas.campana.pendiente")}`
                              : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    {juntable && puede && sigPrimera && (
                      <button
                        type="button"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] text-info hover:underline disabled:opacity-60 min-h-[44px] fino:min-h-0"
                        disabled={guardando === `${r.reservaId}:${u.clave}`}
                        onClick={() =>
                          void juntarOSeparar(
                            r.reservaId,
                            { juntar: [u.ultima.vallaId, sigPrimera.vallaId] },
                            t("vallas.campana.juntadas", {
                              vallas: `${u.ultima.numero}, ${sigPrimera.numero}`,
                            }),
                            u.clave,
                          )
                        }
                      >
                        <Link2 className="h-3 w-3" aria-hidden />
                        {t("vallas.campana.juntar", {
                          valla: sigPrimera.numero,
                        })}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </CardColapsable>
  );
}

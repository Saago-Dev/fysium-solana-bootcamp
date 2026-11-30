"use client";

import React, { useState } from "react";
import {
  clusterApiUrl,
  Connection,
  PublicKey,
  SystemProgram,
  TransactionMessage,
  VersionedTransaction,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";

const ALFABETO_BS58 =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function aBase58(bytes: Uint8Array): string {
  const digitos: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    let acarreo = bytes[i];
    for (let j = 0; j < digitos.length; j++) {
      acarreo += digitos[j] << 8;
      digitos[j] = acarreo % 58;
      acarreo = (acarreo / 58) | 0;
    }
    while (acarreo > 0) {
      digitos.push(acarreo % 58);
      acarreo = (acarreo / 58) | 0;
    }
  }
  let resultado = "";
  for (let i = 0; i < bytes.length && bytes[i] === 0; i++) {
    resultado += "1";
  }
  for (let i = digitos.length - 1; i >= 0; i--) {
    resultado += ALFABETO_BS58[digitos[i]];
  }
  return resultado;
}

interface Ejercicio {
  id: string;
  nombre: string;
  series: string;
  zona: string;
}

type TipoLesion = "rodilla" | "hombro" | "lumbar";

const PROTOCOLOS_LESION: Record<
  TipoLesion,
  { titulo: string; icono: string; ejercicios: Ejercicio[] }
> = {
  rodilla: {
    titulo: "Rodilla",
    icono: "🦵",
    ejercicios: [
      {
        id: "rod1",
        nombre: "Isométrico de cuádriceps con toalla",
        series: "4 series x 10 seg",
        zona: "Cuádriceps",
      },
      {
        id: "rod2",
        nombre: "Extensión terminal de rodilla sentado",
        series: "3 series x 12 reps",
        zona: "Articulación",
      },
      {
        id: "rod3",
        nombre: "Elevación de pierna recta en supino",
        series: "3 series x 10 reps",
        zona: "Flexores",
      },
      {
        id: "rod4",
        nombre: "Equilibrio monopodal suave",
        series: "3 series x 20 seg",
        zona: "Estabilidad",
      },
    ],
  },
  hombro: {
    titulo: "Hombro",
    icono: "💪",
    ejercicios: [
      {
        id: "hom1",
        nombre: "Ejercicios pendulares de Codman",
        series: "3 series x 30 seg",
        zona: "Descompresión",
      },
      {
        id: "hom2",
        nombre: "Rotación externa isométrica en pared",
        series: "4 series x 8 seg",
        zona: "Manguito",
      },
      {
        id: "hom3",
        nombre: "Deslizamiento escapular en pared",
        series: "3 series x 10 reps",
        zona: "Escápula",
      },
      {
        id: "hom4",
        nombre: "Flexión asistida con bastón",
        series: "3 series x 12 reps",
        zona: "Movilidad",
      },
    ],
  },
  lumbar: {
    titulo: "Lumbar",
    icono: "🧘",
    ejercicios: [
      {
        id: "lum1",
        nombre: "Inclinación pélvica en colchoneta",
        series: "3 series x 15 reps",
        zona: "Pelvis",
      },
      {
        id: "lum2",
        nombre: "Postura gato-camello suave",
        series: "3 series x 10 reps",
        zona: "Columna",
      },
      {
        id: "lum3",
        nombre: "Puente de glúteo controlado",
        series: "3 series x 12 reps",
        zona: "Core / Glúteo",
      },
      {
        id: "lum4",
        nombre: "Estiramiento rodilla al pecho",
        series: "3 series x 20 seg",
        zona: "Relajación",
      },
    ],
  },
};

const ESCALA_NUMEROS = Array.from({ length: 10 }, (_, i) => i + 1);
export default function Home() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [saldoDevnet, setSaldoDevnet] = useState<number | null>(null);
  const [usuarioGithub, setUsuarioGithub] = useState("");
  const [tokenGithub, setTokenGithub] = useState("");

  const [lesionActiva, setLesionActiva] = useState<TipoLesion>("rodilla");
  const [completados, setCompletados] = useState<string[]>([]);
  const [observacionExtra, setObservacionExtra] = useState("");
  const [nivelDolor, setNivelDolor] = useState<number>(2);

  const [estado, setEstado] = useState("");
  const [txSolana, setTxSolana] = useState("");

  const connection = new Connection(clusterApiUrl("devnet"), "confirmed");

  const infoDolor = (nivel: number) => {
    if (nivel <= 3)
      return {
        texto: "Dolor leve",
        emoji: "🙂",
        color: "bg-emerald-500 text-white border-emerald-600",
      };
    if (nivel <= 6)
      return {
        texto: "Dolor moderado",
        emoji: "😐",
        color: "bg-amber-500 text-white border-amber-600",
      };
    return {
      texto: "Dolor intenso",
      emoji: "😣",
      color: "bg-rose-600 text-white border-rose-700",
    };
  };

  const obtenerProveedorPhantom = () => {
    if (typeof window === "undefined") return null;
    const provider =
      (window as any)?.phantom?.solana || (window as any)?.solana;
    if (provider?.isPhantom) return provider;
    return null;
  };

  const actualizarSaldo = async (direccion: string) => {
    try {
      const pubkey = new PublicKey(direccion);
      const lamports = await connection.getBalance(pubkey);
      setSaldoDevnet(Number(lamports) / Number(LAMPORTS_PER_SOL));
    } catch (e) {
      console.error("Error al obtener saldo:", e);
    }
  };

  const conectarPhantom = async () => {
    const provider = obtenerProveedorPhantom();
    if (!provider) {
      setEstado(
        "⚠️ No se encontró la extensión Phantom. Instálala en tu navegador."
      );
      return;
    }

    try {
      const resp = await provider.connect();
      const direccion = resp.publicKey.toString();
      setWalletAddress(direccion);
      await actualizarSaldo(direccion);
      setEstado("");
    } catch (err) {
      setEstado("❌ Conexión con Phantom cancelada.");
    }
  };

  const cambiarLesion = (nuevaLesion: TipoLesion) => {
    setLesionActiva(nuevaLesion);
    setCompletados([]);
    setEstado("");
  };

  const alternarEjercicio = (id: string) => {
    setCompletados((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const rutinaActual = PROTOCOLOS_LESION[lesionActiva];

  const registrarYCertificar = async () => {
    const usuarioLimpio = usuarioGithub.trim();
    const tokenLimpio = tokenGithub.replace(/[^\x21-\x7E]/g, "");

    if (!walletAddress) {
      setEstado("⚠️ Primero conecta tu billetera Phantom en el Paso 1.");
      return;
    }

    if (saldoDevnet !== null && saldoDevnet < 0.001) {
      setEstado(
        "⚠️ Tu billetera tiene 0 SOL en Devnet. Pide monedas de prueba primero y asegúrate de tener Phantom en red Devnet."
      );
      return;
    }

    if (completados.length === 0) {
      setEstado("⚠️ Marca al menos un ejercicio completado antes de certificar.");
      return;
    }

    if (!usuarioLimpio || !tokenLimpio) {
      setEstado("⚠️ Escribe tu usuario exacto y tu token de GitHub.");
      return;
    }

    const nombresEjercicios = rutinaActual.ejercicios
      .filter((ej) => completados.includes(ej.id))
      .map((ej) => `${ej.nombre} (${ej.series})`)
      .join(", ");

    const reporteFinal = `Zona: ${rutinaActual.titulo} | Dolor EVA: ${nivelDolor}/10 (${infoDolor(nivelDolor).texto}) | Rutina (${completados.length}/${rutinaActual.ejercicios.length}): ${nombresEjercicios}${
      observacionExtra.trim() ? ` | Nota: ${observacionExtra.trim()}` : ""
    }`;

    setEstado("1/2 Guardando rutina en historial de GitHub...");
    setTxSolana("");

    try {
      const respuesta = await fetch("/api/guardar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario: usuarioLimpio,
          token: tokenLimpio,
          nota: reporteFinal,
          wallet: walletAddress,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setEstado(`❌ GitHub dice: ${datos.error}`);
        return;
      }

      setEstado(
        "2/2 ¡Guardado en GitHub! Abre Phantom (en red Devnet) y aprueba..."
      );

      const provider = obtenerProveedorPhantom();
      if (!provider) {
        setEstado("❌ Phantom no está conectado.");
        return;
      }

      const pubkey = new PublicKey(walletAddress);
      const { blockhash, lastValidBlockHeight } =
        await connection.getLatestBlockhash("confirmed");

      const mensajeV0 = new TransactionMessage({
        payerKey: pubkey,
        recentBlockhash: blockhash,
        instructions: [
          SystemProgram.transfer({
            fromPubkey: pubkey,
            toPubkey: pubkey,
            lamports: 1000,
          }),
        ],
      }).compileToV0Message();

      const transaccionV0 = new VersionedTransaction(mensajeV0);
      const bytesTx = transaccionV0.serialize();
      const mensajeBase58 = aBase58(new Uint8Array(bytesTx));

      const { signature } = await provider.request({
        method: "signAndSendTransaction",
        params: {
          message: mensajeBase58,
        },
      });

      setEstado("⏳ Confirmando certificado en la red de Solana...");
      await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        "confirmed"
      );

      await actualizarSaldo(walletAddress);
      setEstado("🎉 ¡Rutina guardada en GitHub y certificada en Solana!");
      setTxSolana(`https://solana.com{signature}?cluster=devnet`);
    } catch (error: any) {
      console.error("Detalle del error:", error);
      setEstado(
        `❌ Error en Solana: ${
          error?.message ||
          "Verifica que Phantom esté en red Devnet (Configuración > Desarrollador)."
        }`
      );
    }
  };

  const porcentajeProgreso = Math.round(
    (completados.length / rutinaActual.ejercicios.length) * 100
  );

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-800">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 border border-slate-100 space-y-5">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-teal-600 mb-1">
            Fysium Traumatología
          </h1>
          <p className="text-slate-500 text-sm">
            Historial en GitHub + Certificación On-Chain en Solana
          </p>
        </div>

        {/* Paso 1: Billetera Solana */}
        <div className="flex flex-col items-center p-4 bg-slate-50 rounded-xl border border-slate-200">
          <span className="text-xs font-semibold uppercase text-slate-400 mb-2">
            Paso 1: Billetera del Paciente
          </span>

          {!walletAddress ? (
            <button
              onClick={conectarPhantom}
              className="bg-purple-600 text-white font-semibold py-2.5 px-5 rounded-xl hover:bg-purple-700 transition cursor-pointer"
            >
              👻 Conectar Phantom
            </button>
          ) : (
            <div className="mt-1 text-center">
              <p className="font-mono text-xs text-teal-700 break-all">
                Conectada: {walletAddress}
              </p>
              <p className="mt-1 text-xs font-bold text-slate-700">
                Saldo en Devnet:{" "}
                {saldoDevnet !== null
                  ? `${saldoDevnet.toFixed(4)} SOL`
                  : "Cargando..."}{" "}
                <button
                  onClick={() => actualizarSaldo(walletAddress)}
                  className="text-purple-600 underline ml-1 cursor-pointer"
                >
                  (Actualizar)
                </button>
              </p>
            </div>
          )}
        </div>

        {/* Paso 2: Selector de Lesión y Rutina */}
        <div className="space-y-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <span className="text-xs font-semibold uppercase text-slate-400 block text-center">
            Paso 2: Selecciona Zona a Rehabilitar
          </span>

          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(PROTOCOLOS_LESION) as TipoLesion[]).map((clave) => {
              const item = PROTOCOLOS_LESION[clave];
              const activo = lesionActiva === clave;
              return (
                <button
                  key={clave}
                  onClick={() => cambiarLesion(clave)}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border transition cursor-pointer flex flex-col items-center gap-1 ${
                    activo
                      ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-teal-400"
                  }`}
                >
                  <span className="text-base">{item.icono}</span>
                  <span>{item.titulo}</span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-between items-center pt-2">
            <span className="text-xs font-semibold uppercase text-slate-400">
              Rutina de {rutinaActual.titulo}
            </span>
            <span className="text-xs font-bold text-teal-600">
              {completados.length}/{rutinaActual.ejercicios.length} (
              {porcentajeProgreso}%)
            </span>
          </div>

          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-teal-500 h-2 transition-all duration-300"
              style={{ width: `${porcentajeProgreso}%` }}
            />
          </div>

          <div className="space-y-2 pt-1">
            {rutinaActual.ejercicios.map((ej) => {
              const marcado = completados.includes(ej.id);
              return (
                <div
                  key={ej.id}
                  onClick={() => alternarEjercicio(ej.id)}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                    marcado
                      ? "bg-teal-50 border-teal-500 text-teal-900"
                      : "bg-white border-slate-200 hover:border-teal-300"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={marcado}
                      onChange={() => {}}
                      className="w-4 h-4 accent-teal-600 cursor-pointer"
                    />
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          marcado ? "line-through text-teal-700" : ""
                        }`}
                      >
                        {ej.nombre}
                      </p>
                      <p className="text-xs text-slate-500">{ej.series}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-slate-100 text-slate-600">
                    {ej.zona}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Escala Visual Analógica de Dolor (EVA 1-10) */}
        <div className="space-y-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase text-slate-400">
              Nivel de Dolor (EVA)
            </span>
            <span className="text-xs font-bold text-slate-700">
              {infoDolor(nivelDolor).emoji} {nivelDolor}/10 —{" "}
              {infoDolor(nivelDolor).texto}
            </span>
          </div>

          <div className="grid grid-cols-10 gap-1">
            {ESCALA_NUMEROS.map((num) => {
              const seleccionado = nivelDolor === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setNivelDolor(num)}
                  className={`py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    seleccionado
                      ? infoDolor(num).color + " scale-105 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>

        {/* Paso 3: Credenciales y Certificación */}
        <div className="space-y-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <span className="text-xs font-semibold uppercase text-slate-400 block text-center">
            Paso 3: Guardar y Certificar Progreso
          </span>

          <input
            type="text"
            autoComplete="off"
            placeholder="Usuario exacto de GitHub"
            value={usuarioGithub}
            onChange={(e) => setUsuarioGithub(e.target.value)}
            className="w-full p-2.5 text-sm border rounded-lg bg-white"
          />

          <input
            type="password"
            autoComplete="new-password"
            placeholder="Tu Token de GitHub (ghp_...)"
            value={tokenGithub}
            onChange={(e) => setTokenGithub(e.target.value)}
            className="w-full p-2.5 text-sm border rounded-lg bg-white"
          />

          <input
            type="text"
            placeholder="Observación opcional (ej. Sin molestias)"
            value={observacionExtra}
            onChange={(e) => setObservacionExtra(e.target.value)}
            className="w-full p-2.5 text-sm border rounded-lg bg-white"
          />

          <button
            onClick={registrarYCertificar}
            className="w-full bg-teal-600 text-white font-medium py-3 px-4 rounded-xl hover:bg-teal-700 transition cursor-pointer"
          >
            Guardar en GitHub y Certificar en Solana
          </button>

          {estado && (
            <p className="text-xs text-center font-medium mt-2 p-2.5 rounded bg-white border break-words">
              {estado}
            </p>
          )}

          {txSolana && (
            <a
              href={txSolana}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-center text-xs font-semibold text-purple-600 underline mt-2"
            >
              🔍 Ver certificado público en Solana Explorer
            </a>
          )}
        </div>
      </div>
    </main>
  );
}

import { NextResponse } from "next/server";
import https from "node:https";

export async function POST(request: Request) {
  try {
    const { usuario, token, nota, wallet } = await request.json();

    // Si el navegador metió "https://github.com", tomamos solo la última parte después de "/"
    const partes = String(usuario).trim().split("/").filter(Boolean);
    const usuarioLimpio = partes[partes.length - 1] || "";

    if (!usuarioLimpio || usuarioLimpio.includes("github.com")) {
      return NextResponse.json(
        { error: "Escribe solo tu nombre de usuario (ej. franciscomendez), sin https://github.com" },
        { status: 400 }
      );
    }

    const nombreArchivo = `avance-${Date.now()}.txt`;
    const texto = `Paciente Wallet: ${wallet || "No conectada"}\nNota: ${nota}\nFecha: ${new Date().toLocaleString()}`;
    const contenidoBase64 = Buffer.from(texto, "utf-8").toString("base64");

    const datosEnviar = JSON.stringify({
      message: `Registro de fisioterapia: ${nota}`,
      content: contenidoBase64,
    });

    const resultado: { status: number; body: string } = await new Promise((resolve, reject) => {
      const req = https.request(
        {
          hostname: "api.github.com",
          path: `/repos/${usuarioLimpio}/registros-fysium/contents/${nombreArchivo}`,
          method: "PUT",
          family: 4,
          headers: {
            Authorization: `Bearer ${String(token).trim()}`,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(datosEnviar),
            "User-Agent": "Fysium-App",
          },
        },
        (res) => {
          let data = "";
          res.on("data", (chunk) => (data += chunk));
          res.on("end", () => resolve({ status: res.statusCode || 500, body: data }));
        }
      );

      req.on("error", (err) => reject(err));
      req.write(datosEnviar);
      req.end();
    });

    const datos = JSON.parse(resultado.body || "{}");

    if (resultado.status >= 200 && resultado.status < 300) {
      return NextResponse.json({
        ok: true,
        url: datos.content?.html_url || "https://github.com",
      });
    } else {
      return NextResponse.json(
        { error: datos.message || `Error HTTP ${resultado.status}` },
        { status: resultado.status }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { error: `${error.code || ""} ${error.message || "Error de red"}` },
      { status: 500 }
    );
  }
}

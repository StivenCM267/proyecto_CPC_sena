// Textos y diseño de los correos. Los colores son los del sitio (azul oscuro y amarillo).
const escapar = (t) =>
  String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const primerNombre = (nombre) => String(nombre || "").trim().split(/\s+/)[0] || "viajero";

function marco(titulo, cuerpoHtml) {
  return `<!doctype html>
<html lang="es"><body style="margin:0;padding:24px;background:#f1f4f8;font-family:Arial,Helvetica,sans-serif;color:#12223b">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
    <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
      <tr><td style="background:#07111f;padding:22px 28px;color:#ffffff;font-size:18px;font-weight:bold">Caminantes por Colombia</td></tr>
      <tr><td style="padding:28px">
        <h1 style="margin:0 0 14px;font-size:21px;color:#07111f">${titulo}</h1>
        ${cuerpoHtml}
      </td></tr>
      <tr><td style="padding:16px 28px;background:#f8fafc;color:#6b7a90;font-size:12px">
        Este mensaje se envió automáticamente desde CPC Turismo. Si no fuiste tú, puedes ignorarlo.
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

function recuperacion({ nombre, enlace, minutos }) {
  const hola = escapar(primerNombre(nombre));
  return {
    asunto: "Restablece tu contraseña · Caminantes por Colombia",
    texto:
      `Hola ${primerNombre(nombre)},\n\n` +
      `Recibimos una solicitud para restablecer la contraseña de tu cuenta. ` +
      `Abre este enlace (vale ${minutos} minutos y se puede usar una sola vez):\n\n${enlace}\n\n` +
      `Si no fuiste tú, ignora este mensaje: tu contraseña no cambiará.`,
    html: marco(
      "Restablece tu contraseña",
      `<p style="margin:0 0 14px;line-height:1.5">Hola ${hola},</p>
       <p style="margin:0 0 22px;line-height:1.5">Recibimos una solicitud para restablecer la contraseña de tu cuenta. El enlace vale <b>${minutos} minutos</b> y se puede usar <b>una sola vez</b>.</p>
       <p style="margin:0 0 22px"><a href="${escapar(enlace)}" style="display:inline-block;background:#f5b83d;color:#07111f;text-decoration:none;font-weight:bold;padding:13px 26px;border-radius:999px">Crear nueva contraseña</a></p>
       <p style="margin:0 0 8px;font-size:13px;color:#6b7a90">Si el botón no funciona, copia este enlace en tu navegador:</p>
       <p style="margin:0 0 18px;font-size:12px;word-break:break-all;color:#2f6fd1">${escapar(enlace)}</p>
       <p style="margin:0;font-size:13px;color:#6b7a90">Si no fuiste tú, ignora este mensaje: tu contraseña no cambiará.</p>`
    )
  };
}

function passwordCambiada({ nombre }) {
  const hola = escapar(primerNombre(nombre));
  return {
    asunto: "Tu contraseña fue cambiada · Caminantes por Colombia",
    texto:
      `Hola ${primerNombre(nombre)},\n\nLa contraseña de tu cuenta se acaba de cambiar. ` +
      `Si fuiste tú, no tienes que hacer nada. Si no fuiste tú, restablécela de inmediato desde "¿Olvidaste tu contraseña?" y contacta a la agencia.`,
    html: marco(
      "Tu contraseña fue cambiada",
      `<p style="margin:0 0 14px;line-height:1.5">Hola ${hola},</p>
       <p style="margin:0 0 14px;line-height:1.5">La contraseña de tu cuenta se acaba de cambiar. Si fuiste tú, no tienes que hacer nada.</p>
       <p style="margin:0;line-height:1.5"><b>¿No fuiste tú?</b> Restablécela de inmediato desde “¿Olvidaste tu contraseña?” y contacta a la agencia.</p>`
    )
  };
}

module.exports = { recuperacion, passwordCambiada };

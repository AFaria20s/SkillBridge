import nodemailer from 'nodemailer'

let transporter = null

// sem SMTP_HOST configurado (desenvolvimento) os emails são escritos na consola
function getTransporter() {
  if (!process.env.SMTP_HOST) {
    return null
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    })
  }

  return transporter
}

export function isMailerConfigured() {
  return Boolean(process.env.SMTP_HOST)
}

// liga-se ao servidor SMTP e confirma o login, sem enviar nada
export async function verifyMailer() {
  const activeTransporter = getTransporter()
  return activeTransporter ? activeTransporter.verify() : false
}

export async function sendMail({ to, subject, text }) {
  const activeTransporter = getTransporter()

  if (!activeTransporter) {
    console.log(`[mailer] Email para ${to}: ${subject}\n${text}`)
    return
  }

  await activeTransporter.sendMail({
    from: process.env.MAIL_FROM || 'SkillBridge <no-reply@skillbridge.local>',
    to,
    subject,
    text,
  })
}

export function sendPasswordResetEmail({ to, name, resetUrl, expiresInMinutes }) {
  return sendMail({
    to,
    subject: 'Recuperar palavra-passe — SkillBridge',
    text: [
      `Olá ${name},`,
      '',
      'Recebemos um pedido para redefinir a palavra-passe da tua conta SkillBridge.',
      `Abre este link para escolheres uma nova (válido durante ${expiresInMinutes} minutos):`,
      '',
      resetUrl,
      '',
      'Se não foste tu, ignora este email: a tua palavra-passe continua igual.',
    ].join('\n'),
  })
}

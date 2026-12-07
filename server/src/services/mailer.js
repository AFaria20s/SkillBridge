import nodemailer from 'nodemailer'

const BREVO_API_URL = 'https://api.brevo.com/v3'
const DEFAULT_SENDER = 'SkillBridge <no-reply@skillbridge.local>'

let transporter = null

// ordem de escolha:
// 1. BREVO_API_KEY → API HTTPS do Brevo (funciona no Render grátis, que bloqueia as portas SMTP)
// 2. SMTP_HOST     → SMTP (ex.: Gmail em desenvolvimento)
// 3. nada          → os emails são escritos na consola
export function getMailProvider() {
  if (process.env.BREVO_API_KEY) {
    return 'brevo'
  }

  if (process.env.SMTP_HOST) {
    return 'smtp'
  }

  return 'console'
}

export function isMailerConfigured() {
  return getMailProvider() !== 'console'
}

// "SkillBridge <x@y.pt>" → { name: 'SkillBridge', email: 'x@y.pt' }
export function parseSender(value = process.env.MAIL_FROM || DEFAULT_SENDER) {
  const match = value.match(/^\s*(.*?)\s*<\s*([^>]+?)\s*>\s*$/)

  if (match) {
    const name = match[1].replace(/^"|"$/g, '')
    return name ? { name, email: match[2] } : { email: match[2] }
  }

  return { email: value.trim() }
}

function getTransporter() {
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

async function brevoRequest(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${BREVO_API_URL}${path}`, {
    method,
    headers: {
      accept: 'application/json',
      'api-key': process.env.BREVO_API_KEY,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    let detail = ''

    try {
      const payload = await response.json()
      detail = payload?.message || payload?.code || ''
    } catch {
      // resposta sem JSON
    }

    const error = new Error(`Brevo respondeu ${response.status}${detail ? `: ${detail}` : ''}`)
    error.status = response.status
    throw error
  }

  return response.json().catch(() => null)
}

// confirma as credenciais sem enviar nada
export async function verifyMailer() {
  const provider = getMailProvider()

  if (provider === 'brevo') {
    await brevoRequest('/account')
    return true
  }

  if (provider === 'smtp') {
    return getTransporter().verify()
  }

  return false
}

export async function sendMail({ to, subject, text }) {
  const provider = getMailProvider()

  if (provider === 'brevo') {
    await brevoRequest('/smtp/email', {
      method: 'POST',
      body: {
        sender: parseSender(),
        to: [{ email: to }],
        subject,
        textContent: text,
      },
    })
    return
  }

  if (provider === 'smtp') {
    await getTransporter().sendMail({
      from: process.env.MAIL_FROM || DEFAULT_SENDER,
      to,
      subject,
      text,
    })
    return
  }

  console.log(`[mailer] Email para ${to}: ${subject}\n${text}`)
}

export function sendEmailVerificationEmail({ to, name, verifyUrl, expiresInHours }) {
  return sendMail({
    to,
    subject: 'Confirma o teu email — SkillBridge',
    text: [
      `Olá ${name},`,
      '',
      'Obrigado por te registares no SkillBridge!',
      `Abre este link para confirmares o teu email e ativares a conta (válido durante ${expiresInHours} horas):`,
      '',
      verifyUrl,
      '',
      'Se não foste tu que criaste esta conta, ignora este email.',
    ].join('\n'),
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

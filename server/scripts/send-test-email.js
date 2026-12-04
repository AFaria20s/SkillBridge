import 'dotenv/config'
import { isMailerConfigured, sendMail, verifyMailer } from '../src/services/mailer.js'

// uso: npm run mail:test -- destinatario@exemplo.pt
const recipient = process.argv[2]

if (!recipient) {
  console.error('Indica o destinatário: npm run mail:test -- destinatario@exemplo.pt')
  process.exit(1)
}

if (!isMailerConfigured()) {
  console.error('SMTP_HOST não está definido no server/.env: os emails só aparecem na consola.')
  process.exit(1)
}

try {
  console.log(`A ligar a ${process.env.SMTP_HOST}:${process.env.SMTP_PORT || 587}…`)
  await verifyMailer()
  console.log('Login SMTP aceite.')

  await sendMail({
    to: recipient,
    subject: 'Teste de email — SkillBridge',
    text: 'Se estás a ler isto, o envio de emails do SkillBridge está a funcionar.',
  })
  console.log(`Email de teste enviado para ${recipient}. Vê também a pasta de spam.`)
} catch (error) {
  console.error('O envio falhou:', error.message)

  if (error.code === 'EAUTH') {
    console.error('O servidor recusou o utilizador/palavra-passe (SMTP_USER / SMTP_PASS).')
  } else if (['ECONNECTION', 'ETIMEDOUT', 'ESOCKET'].includes(error.code)) {
    console.error('Não foi possível ligar: confirma SMTP_HOST, SMTP_PORT e SMTP_SECURE.')
  }

  process.exitCode = 1
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getMailProvider, parseSender, sendMail, verifyMailer } from '../src/services/mailer.js'

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }
}

beforeEach(() => {
  vi.stubEnv('BREVO_API_KEY', '')
  vi.stubEnv('SMTP_HOST', '')
  vi.stubEnv('MAIL_FROM', 'SkillBridge <skillbridge.site@gmail.com>')
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('getMailProvider', () => {
  it('prefere o Brevo, depois o SMTP e por fim a consola', () => {
    expect(getMailProvider()).toBe('console')

    vi.stubEnv('SMTP_HOST', 'smtp.gmail.com')
    expect(getMailProvider()).toBe('smtp')

    vi.stubEnv('BREVO_API_KEY', 'chave')
    expect(getMailProvider()).toBe('brevo')
  })
})

describe('parseSender', () => {
  it('separa o nome do email', () => {
    expect(parseSender('SkillBridge <a@b.pt>')).toEqual({ name: 'SkillBridge', email: 'a@b.pt' })
    expect(parseSender('"Skill Bridge" <a@b.pt>')).toEqual({ name: 'Skill Bridge', email: 'a@b.pt' })
    expect(parseSender('<a@b.pt>')).toEqual({ email: 'a@b.pt' })
    expect(parseSender(' a@b.pt ')).toEqual({ email: 'a@b.pt' })
  })
})

describe('sendMail com o Brevo', () => {
  beforeEach(() => {
    vi.stubEnv('BREVO_API_KEY', 'chave-de-teste')
  })

  it('envia pela API HTTPS com a chave e o remetente configurados', async () => {
    fetch.mockResolvedValue(jsonResponse({ messageId: 'x' }, 201))

    await sendMail({ to: 'ana@teste.pt', subject: 'Assunto', text: 'Olá' })

    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('https://api.brevo.com/v3/smtp/email')
    expect(options.method).toBe('POST')
    expect(options.headers['api-key']).toBe('chave-de-teste')
    expect(JSON.parse(options.body)).toEqual({
      sender: { name: 'SkillBridge', email: 'skillbridge.site@gmail.com' },
      to: [{ email: 'ana@teste.pt' }],
      subject: 'Assunto',
      textContent: 'Olá',
    })
  })

  it('lança um erro com o estado e a mensagem do Brevo', async () => {
    fetch.mockResolvedValue(jsonResponse({ code: 'unauthorized', message: 'Key not found' }, 401))

    await expect(sendMail({ to: 'ana@teste.pt', subject: 'x', text: 'y' })).rejects.toMatchObject({
      status: 401,
      message: 'Brevo respondeu 401: Key not found',
    })
  })

  it('verifyMailer confirma a chave sem enviar email', async () => {
    fetch.mockResolvedValue(jsonResponse({ email: 'conta@b.pt' }))

    await expect(verifyMailer()).resolves.toBe(true)
    expect(fetch.mock.calls[0][0]).toBe('https://api.brevo.com/v3/account')
    expect(fetch.mock.calls[0][1].method).toBe('GET')
  })
})

describe('sendMail sem configuração', () => {
  it('escreve o email na consola e não chama nenhuma API', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})

    await sendMail({ to: 'ana@teste.pt', subject: 'Assunto', text: 'Olá' })

    expect(log).toHaveBeenCalledWith(expect.stringContaining('[mailer] Email para ana@teste.pt'))
    expect(fetch).not.toHaveBeenCalled()
  })
})

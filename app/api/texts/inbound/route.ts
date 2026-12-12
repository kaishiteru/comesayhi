import { FIRST_REPLY, LATER_REPLY, isValidTwilioSignature, receiveText } from '@/lib/texts'

/**
 * Where the text provider (Twilio) delivers texts sent to the line.
 * Set TWILIO_AUTH_TOKEN and TEXT_WEBHOOK_URL (this route's public address) to turn it on.
 */
export async function POST(request: Request): Promise<Response> {
  const authToken = process.env.TWILIO_AUTH_TOKEN
  const webhookUrl = process.env.TEXT_WEBHOOK_URL
  if (!authToken || !webhookUrl) {
    return new Response('The text line is not set up.', { status: 503 })
  }

  const form = await request.formData()
  const params: Record<string, string> = {}
  form.forEach((value, key) => {
    if (typeof value === 'string') params[key] = value
  })
  if (!isValidTwilioSignature(authToken, webhookUrl, params, request.headers.get('x-twilio-signature'))) {
    return new Response('Signature check failed.', { status: 403 })
  }
  if (!params.From || !params.MessageSid) {
    return new Response('Missing sender or message id.', { status: 400 })
  }

  const outcome = await receiveText({
    messageId: params.MessageSid,
    from: params.From,
    body: params.Body ?? '',
  })
  // A retried delivery gets no second reply.
  const reply = outcome.duplicate ? '' : outcome.opened ? FIRST_REPLY : LATER_REPLY
  const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response>${
    reply ? `<Message>${reply}</Message>` : ''
  }</Response>`
  return new Response(twiml, { headers: { 'Content-Type': 'text/xml' } })
}

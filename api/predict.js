import schema from '../fields.json' with { type: 'json' }
import { predict } from '../model/predict.mjs'

const fields = schema.groups.flatMap(group => group.fields)

function validate(values) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) {
    throw new Error('Enter patient and test values.')
  }

  return Object.fromEntries(fields.map(({ name, label, options, min, step }) => {
    const value = values[name]
    if (options) {
      if (!options.some(option => option.value === value)) {
        throw new Error(`Choose a value for ${label}.`)
      }
      return [name, value === 'unknown' ? null : Number(value)]
    }

    const number = typeof value === 'number' || (typeof value === 'string' && value.trim())
      ? Number(value)
      : NaN
    if (!Number.isFinite(number) || number < min || (step === '1' && !Number.isInteger(number))) {
      throw new Error(`Enter a valid value for ${label}.`)
    }
    return [name, number]
  }))
}

function json(status, body, headers = {}) {
  return Response.json(body, { status, headers: { ...headers, 'Cache-Control': 'no-store' } })
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return json(405, { error: 'Use POST for predictions.' }, { Allow: 'POST' })
    if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
      return json(415, { error: 'Send the form as JSON.' })
    }
    const decoder = new TextDecoder()
    let length = 0
    let body = ''
    if (request.body) {
      for await (const chunk of request.body) {
        length += chunk.byteLength
        if (length > 4096) return json(413, { error: 'Form is too large.' })
        body += decoder.decode(chunk, { stream: true })
      }
      body += decoder.decode()
    }

    let values
    try {
      values = validate(JSON.parse(body))
    } catch (error) {
      return json(400, {
        error: error instanceof SyntaxError ? 'Invalid JSON form data.' : error.message,
      })
    }
    return json(200, predict(values))
  },
}

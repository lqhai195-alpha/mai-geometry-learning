import { NextResponse } from 'next/server'

export function jsonError(message: string, status: number, code: string): NextResponse {
  return NextResponse.json({ error: message, code }, { status })
}

export function jsonServiceUnavailable(message: string, code: string): NextResponse {
  return jsonError(message, 503, code)
}

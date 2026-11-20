import React from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

export function plainMathToLatex(text: string): string {
  return text
    .replace(/\((\d+)\/(\d+)\)/g, '\\dfrac{$1}{$2}')
    .replace(/\(([^\s()]+)\)\/(\d+)/g, '\\dfrac{$1}{$2}')
    .replace(/(\d+π?)\/(\d+)/g, '\\dfrac{$1}{$2}')
    .replace(/\b(\d*[a-zA-Z])\/(\d+)\b/g, '\\dfrac{$1}{$2}')
    .replace(/\b([a-zA-Z])\/([a-zA-Z])\b/g, '\\dfrac{$1}{$2}')
    .replace(/Sđáy/g, 'S_{\\text{đáy}}')
    .replace(/Cđáy/g, 'C_{\\text{đáy}}')
    .replace(/Sxq/g, 'S_{xq}')
    .replace(/Stp/g, 'S_{tp}')
    .replace(/V(chóp|lăng trụ|trụ|nón|cầu)/g, 'V_{\\text{$1}}')
    .replace(/π/g, '\\pi ')
    .replace(/×/g, '\\times ')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/([\p{L}\d}])\.(?=[\p{L}{])/gu, '$1\\cdot ')
}

export function LessonMath({ text, latex }: { text: string; latex?: string }) {
  const source = (latex ?? plainMathToLatex(text))
    .replace(/\\frac/g, '\\dfrac')
    .replace(/([SC])_\{đáy\}/g, '$1_{\\text{đáy}}')
  const html = katex.renderToString(source, { throwOnError: false, output: 'htmlAndMathml' })
  return <span className="lesson-math" aria-label={text} dangerouslySetInnerHTML={{ __html: html }} />
}

const MATH_PARTS = /((?:\([^\s()]+\)\/\d+|\d+π?\/\d+|\b\d*[a-zA-Z]\/\d+\b|\b[a-zA-Z]\/[a-zA-Z]\b)|(?:Sđáy|Cđáy|Sxq|Stp|Vchóp|Vlăng trụ|Vtrụ|Vnón|Vcầu))/g

export function LessonMathText({ text }: { text: string }) {
  return <>{text.split(MATH_PARTS).map((part, index) =>
    index % 2 === 1 ? <LessonMath key={index} text={part} /> : part,
  )}</>
}

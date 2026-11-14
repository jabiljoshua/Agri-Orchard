import GlossaryTerm from './GlossaryTerm'

// Known technical phrases, matched case-insensitively inside plain strings.
// Longer phrases must come first so they win over shorter overlaps.
const GLOSSARY_PATTERNS = [
  { key: 'iotTelemetry', re: /IoT\s+telemetry/i },
  { key: 'edgeDeployment', re: /edge\s+deployment/i },
  { key: 'macroF1', re: /Macro[-\s]?F1/i },
  { key: 'p95', re: /p95/i },
  { key: 'mqtt', re: /MQTT/i },
  { key: 'arima', re: /ARIMA(?![A-Z])/i },
]

/**
 * Scans a plain string and wraps known technical terms in definition tooltips.
 * Usage: <TechText text={someString} />
 */
export default function TechText({ text }) {
  if (typeof text !== 'string' || !text) return text || null

  const nodes = []
  let rest = text
  let cursor = 0
  let guard = 0

  while (rest && guard < 200) {
    guard += 1
    let best = null
    for (const { key, re } of GLOSSARY_PATTERNS) {
      const m = re.exec(rest)
      if (m && (best === null || m.index < best.match.index)) {
        best = { key, match: m }
      }
    }
    if (!best) break

    const { key, match } = best
    const before = rest.slice(0, match.index)
    if (before) nodes.push(<span key={`t${cursor++}`}>{before}</span>)
    nodes.push(
      <GlossaryTerm key={`g${cursor++}`} termKey={key}>
        {match[0]}
      </GlossaryTerm>
    )
    rest = rest.slice(match.index + match[0].length)
  }

  if (rest) nodes.push(<span key={`t${cursor++}`}>{rest}</span>)
  return <>{nodes}</>
}

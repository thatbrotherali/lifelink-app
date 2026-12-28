import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router';

/** Shows the small part of Markdown that the working papers use. Text only: nothing in a paper can run or load anything. */
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|<https?:\/\/[^>\s]+>|https?:\/\/[^\s)<>]+[^\s)<>.,;:]|(?<![\w*])\*[^*\s][^*]*\*(?!\w))/g;
function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((p, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{p.replace(/\\([\\`*_{}[\]()#+.!|-])/g, '$1')}</Fragment>;
    if (p.startsWith('**')) return <strong key={i}>{inline(p.slice(2, -2))}</strong>;
    if (p.startsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith('*')) return <em key={i}>{p.slice(1, -1)}</em>;
    const m = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(p);
    const url = m?.[2] ?? p.replace(/^<|>$/g, '');
    const name = m?.[1] ?? url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    if (/^https?:\/\//.test(url)) return <a key={i} href={url} target="_blank" rel="noreferrer">{name}</a>;
    const paper = /(?:^|\/)(\d\d)-[^/]+\.md/.exec(url) ? undefined : /^([A-Z]\d)$/.exec(url)?.[1];
    return paper ? <Link key={i} to={`/credits/papers/${paper}`}>{name}</Link> : <Fragment key={i}>{name}</Fragment>;
  });
}

const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|'));
const LIST = /^(\s*)([-*]|\d+[.)])\s+(.*)$/;

export function Text({ source, top = 2 }: { source: string; top?: 2 | 3 }) {
  const lines = source.split('\n');
  const out: ReactNode[] = [];
  let i = 0;
  const list = (depth: number): ReactNode => {
    const first = LIST.exec(lines[i]!)!;
    const ordered = /\d/.test(first[2]!);
    const items: ReactNode[] = [];
    const startAt = ordered ? parseInt(first[2]!, 10) : undefined;
    while (i < lines.length) {
      const m = LIST.exec(lines[i]!);
      if (!m || m[1]!.length < depth || (m[1]!.length === depth && /\d/.test(m[2]!) !== ordered)) break;
      let body = m[3]!;
      i++;
      const inner: ReactNode[] = [];
      while (i < lines.length) {
        const next = LIST.exec(lines[i]!);
        if (next && next[1]!.length > depth) inner.push(<Fragment key={i}>{list(next[1]!.length)}</Fragment>);
        else if (!next && /^\s+\S/.test(lines[i]!)) body += ` ${lines[i++]!.trim()}`;
        else break;
      }
      items.push(<li key={i}>{inline(body)}{inner}</li>);
      if (lines[i] === '' && LIST.test(lines[i + 1] ?? '') && LIST.exec(lines[i + 1]!)![1]!.length >= depth) i++;
    }
    return ordered ? <ol start={startAt}>{items}</ol> : <ul>{items}</ul>;
  };
  while (i < lines.length) {
    const line = lines[i]!;
    const key = i;
    const h = /^(#{1,5})\s+(.*)$/.exec(line);
    if (!line.trim() || /^\s*(-{3,}|\*{3,})\s*$/.test(line)) i++;
    else if (h) {
      const Tag = `h${Math.min(6, Math.max(top, h[1]!.length + top - 2))}` as 'h2';
      out.push(<Tag key={key}>{inline(h[2]!)}</Tag>);
      i++;
    } else if (/^\s*```/.test(line)) {
      const code: string[] = [];
      for (i++; i < lines.length && !/^\s*```/.test(lines[i]!); i++) code.push(lines[i]!);
      i++;
      out.push(<pre key={key} tabIndex={0}><code>{code.join('\n')}</code></pre>);
    } else if (/^\s*\|/.test(line) && /^\s*\|?[\s:|-]+$/.test(lines[i + 1] ?? '')) {
      const head = cells(line);
      const rows: string[][] = [];
      for (i += 2; i < lines.length && /^\s*\|/.test(lines[i]!); i++) rows.push(cells(lines[i]!));
      out.push(
        <div key={key} className="credits-table" tabIndex={0} role="group" aria-label={head.filter(Boolean).join(', ')}>
          <table><thead><tr>{head.map((c, n) => <th key={n} scope="col">{inline(c)}</th>)}</tr></thead>
            <tbody>{rows.map((r, n) => <tr key={n}>{r.map((c, x) => <td key={x}>{inline(c)}</td>)}</tr>)}</tbody></table>
        </div>);
    } else if (LIST.test(line)) out.push(<Fragment key={key}>{list(LIST.exec(line)![1]!.length)}</Fragment>);
    else if (/^\s*>/.test(line)) {
      const quote: string[] = [];
      for (; i < lines.length && /^\s*>/.test(lines[i]!); i++) quote.push(lines[i]!.replace(/^\s*>\s?/, ''));
      out.push(<blockquote key={key}><p>{inline(quote.join(' '))}</p></blockquote>);
    } else {
      const para: string[] = [];
      for (; i < lines.length && lines[i]!.trim() && !/^(#{1,5}\s|\s*```|\s*\||\s*>)/.test(lines[i]!) && !(para.length && LIST.test(lines[i]!)); i++) para.push(lines[i]!.trim());
      if (!para.length) para.push(lines[i++]!);
      out.push(<p key={key}>{inline(para.join(' '))}</p>);
    }
  }
  return <div className="credits-text">{out}</div>;
}

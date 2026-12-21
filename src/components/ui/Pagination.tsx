import { memo, useMemo } from 'react'

type Props = {
  page: number
  lastPage: number
  from: number
  to: number
  total: number
  perPage: number
  onPage: (page: number) => void
  onPerPage: (perPage: number) => void
}

function Pagination({ page, lastPage, from, to, total, perPage, onPage, onPerPage }: Props) {
  const pages = useMemo(() => {
    const list: number[] = []
    const start = Math.max(1, page - 1)
    const end = Math.min(lastPage, start + 2)
    for (let i = start; i <= end; i += 1) list.push(i)
    return list
  }, [page, lastPage])

  return (
    <div className="pager">
      <span className="muted">Showing {from}–{to} of {total}</span>
      <div className="pages">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)}>Prev</button>
        {pages.map((item) => (
          <button key={item} className={item === page ? 'active' : ''} onClick={() => onPage(item)}>{item}</button>
        ))}
        <button disabled={page >= lastPage} onClick={() => onPage(page + 1)}>Next</button>
      </div>
      <label className="muted">
        Rows per page
        <select value={perPage} onChange={(event) => onPerPage(Number(event.target.value))}>
          {[8, 16, 24].map((size) => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
    </div>
  )
}

export default memo(Pagination)

import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus } from '@phosphor-icons/react'
import { Button, Card, Field, Input, Modal, Notice, SectionHeader, StatusPill, Table } from '../../components/ui.jsx'
import { useStore } from '../../lib/store.jsx'
import { money, percent } from '../../lib/format.js'

export function ProductsPage() {
  const store = useStore()
  useEffect(() => { store.loadProducts() }, [store.loadProducts])
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', price: '', profit: '' })

  const rows = useMemo(() => store.products.map((product) => ({
    ...product,
    cost: Number(product.price) - Number(product.profit),
    margin: product.price ? Math.round((product.profit / product.price) * 100) : 0,
  })), [store.products])

  const openAdd = () => {
    setEditing(null)
    setForm({ name: '', price: '', profit: '' })
    setOpen(true)
  }

  const openEdit = (product) => {
    setEditing(product.id)
    setForm({ name: product.name, price: product.price, profit: product.profit })
    setOpen(true)
  }

  const price = Number(form.price) || 0
  const profit = Number(form.profit) || 0
  const valid = form.name.trim() && price > 0 && profit >= 0 && profit <= price

  const save = (event) => {
    event.preventDefault()
    if (!valid) return
    const payload = { name: form.name.trim(), price, profit }
    if (editing) store.updateProduct(editing, payload)
    else store.addProduct(payload)
    setOpen(false)
  }

  return (
    <div className="space-y-5">
      <Notice tone="info">التكلفة = السعر − الربح. تعديل المنتج مش هيأثر على التقارير القديمة.</Notice>
      <Card>
        <SectionHeader title="قائمة المنتجات" subtitle={`${store.products.length} منتج`} action={<Button iconLeft={Plus} onClick={openAdd}>إضافة منتج</Button>} />
        <Table
          columns={[
            { key: 'name', label: 'المنتج', render: (row) => <span className="font-bold">{row.name}</span> },
            { key: 'price', label: 'سعر البيع', render: (row) => <span className="num">{money(row.price)}</span> },
            { key: 'profit', label: 'الربح', render: (row) => <span className="num font-bold text-burgundy-500">{money(row.profit)}</span> },
            { key: 'cost', label: 'التكلفة', render: (row) => <span className="num text-brown-500">{money(row.cost)}</span> },
            { key: 'margin', label: 'هامش الربح', render: (row) => <span className="num">{percent(row.margin)}</span> },
            { key: 'active', label: 'الحالة', render: (row) => <StatusPill status={row.active ? 'used' : 'void'}>{row.active ? 'فعّال' : 'موقوف'}</StatusPill> },
            { key: 'actions', label: 'إجراءات', render: (row) => <Button variant="ghost" size="sm" icon={Pencil} onClick={() => openEdit(row)}>تعديل</Button> },
          ]}
          rows={rows}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'تعديل منتج' : 'إضافة منتج'}>
        <form onSubmit={save} className="space-y-4">
          <Field label="اسم المنتج"><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="مثلًا: سبانيش لاتيه" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="سعر البيع (ج)"><Input type="number" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} inputMode="decimal" dir="ltr" /></Field>
            <Field label="الربح (ج)"><Input type="number" min="0" max={price || undefined} value={form.profit} onChange={(event) => setForm({ ...form, profit: event.target.value })} inputMode="decimal" dir="ltr" /></Field>
          </div>
          <div className="rounded-md bg-cream-50 p-4 text-sm font-semibold text-brown-700">
            التكلفة: <span className="num text-burgundy-500">{money(Math.max(0, price - profit))}</span> · الهامش: <span className="num text-burgundy-500">{price ? percent((profit / price) * 100) : '0%'}</span>
          </div>
          {!valid && (form.name || price || profit) ? <p className="text-sm font-semibold text-danger">الربح لازم يكون أقل من أو يساوي السعر، والاسم مطلوب.</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button type="submit" disabled={!valid}>حفظ</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

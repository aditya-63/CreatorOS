import { useState, type FormEvent } from 'react';
import { Banknote, CalendarDays, CircleDollarSign, Clock, FileText, Plus, Receipt } from 'lucide-react';
import { balance, demoDeals, due, gross, isoDay, money, received, showDate, status, type Deal, type Payment } from './data';
import { Badge, Chart, Empty, Field, Heading, Link, Panel, Readout, Stats, useApp } from './ui';

const base = '/business/deals';
const todayFor = (zone: string) => isoDay(zone);
const initialDeal = (timezone: string): Deal => ({ id: '', brand: '', agency: '', email: '', date: todayFor(timezone), days: 30, terms: 'Invoice date', net: 0, tax: 18, currency: 'INR', payments: [], draft: '' });
const paymentTotals = (deal: Deal, from: string, until: string) => {
  let amount = 0, net = 0;
  const entries = [...deal.payments].sort((a, b) => a.at.localeCompare(b.at));
  let cumulative = 0;
  for (const payment of entries) {
    const prior = cumulative;
    cumulative += payment.amount;
    if (payment.at < from || payment.at > until) continue;
    amount += payment.amount;
    net += Math.round(cumulative * deal.net / gross(deal)) - Math.round(prior * deal.net / gross(deal));
  }
  return { amount, net };
};
export function Business() {
  const { workspace, path } = useApp();
  const sample = !workspace.deals.length && workspace.sample;
  const deals = sample ? demoDeals : workspace.deals;
  const [filter, setFilter] = useState('All');
  const [currency, setCurrency] = useState('');
  const [chosen, setChosen] = useState(new URLSearchParams(location.search).get('id') || '');
  const [horizon, setHorizon] = useState(3);
  const [assumption, setAssumption] = useState(0);
  const [, , section, id, operation] = path.split('/');
  const asOf = sample ? '2026-12-11' : todayFor(workspace.persona.timezone);
  if (id === 'new') return <DealForm draftDeal={initialDeal(workspace.persona.timezone)} />;
  if (id) {
    const deal = deals.find(item => item.id === id);
    if (!deal) return <><Heading title="Deal unavailable" subtitle="This collaboration could not be found." /><Link className="button" to={base}>Back to deals</Link></>;
    if (operation === 'payments' && !sample) return <PaymentForm deal={deal} />;
    return <DealForm draftDeal={deal} sample={sample} followup={operation === 'communications'} />;
  }
  const title = section === 'payments' ? 'Payments' : section === 'revenue' ? 'Revenue analytics' : section === 'planning' ? 'Revenue planning' : 'Brand deals & revenue';
  const currencies = [...new Set(deals.map(deal => deal.currency))];
  const unit = currencies.includes(currency) ? currency : currencies[0] || 'INR';
  const inCurrency = deals.filter(deal => deal.currency === unit);
  const month = asOf.slice(0, 7);
  const cash = inCurrency.reduce((sum, deal) => { const receipt = paymentTotals(deal, month + '-01', asOf); return { net: sum.net + receipt.net, tax: sum.tax + receipt.amount - receipt.net }; }, { net: 0, tax: 0 });
  const outstanding = inCurrency.reduce((sum, deal) => sum + balance(deal), 0);
  const overdue = inCurrency.filter(deal => status(deal, asOf) === 'Overdue').reduce((sum, deal) => sum + balance(deal), 0);
  const matches = inCurrency.filter(deal => filter === 'All' || status(deal, asOf) === filter || (filter === 'Partial' && received(deal) > 0 && balance(deal) > 0));
  const selected = matches.find(deal => deal.id === chosen) || matches[0];
  const points = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(month + '-01T00:00:00Z');
    date.setUTCMonth(date.getUTCMonth() + i - 5);
    const key = date.toISOString().slice(0, 7);
    return { label: new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(date) + (key === month ? ' MTD' : ''),
      value: inCurrency.reduce((sum, deal) => sum + paymentTotals(deal, key + '-01', key === month ? asOf : key + '-31').net, 0) };
  });
  const baseline = points.slice(0, -1).reduce((total, point) => total + point.value, 0) / (points.length - 1);
  return <>
    <Heading title={title} subtitle="Track collaborations, payment terms and cash receipts."><Badge>{sample ? 'Sample data · ' : ''}{showDate(asOf)} · {unit}</Badge><Link className="button primary" to={base + '/new'}><Plus size={16} /> Add deal</Link></Heading>
    <Stats items={[
      { label: 'Net receipts', value: money(cash.net, unit), meta: 'Month to date', icon: <Banknote size={17} /> },
      { label: 'Gross outstanding', value: money(outstanding, unit), meta: 'Open balances', icon: <CircleDollarSign size={17} /> },
      { label: 'Gross overdue', value: money(overdue, unit), meta: 'Past due as of ' + showDate(asOf), icon: <Clock size={17} /> },
      { label: 'Tax received', value: money(cash.tax, unit), meta: 'Allocated receipts · Month to date', icon: <Receipt size={17} /> },
    ]} />
    <div className="split">
      <Panel title={section === 'payments' ? 'Payment ledger' : 'Collaborations'} subtitle="Open a collaboration to review its terms and receipts.">
        <div className="filters"><select aria-label="Payment status" value={filter} onChange={e => setFilter(e.target.value)}>{['All','Overdue','Partial','Scheduled','Paid'].map(value => <option key={value}>{value}</option>)}</select>
          <select aria-label="Reporting currency" value={unit} onChange={e => setCurrency(e.target.value)}>{(currencies.length ? currencies : [unit]).map(value => <option key={value}>{value}</option>)}</select></div>
        {matches.length ? <div className="table-wrap"><table><thead><tr><th>Brand</th><th>Agency</th><th>Due date</th><th>Outstanding</th><th>Status</th></tr></thead><tbody>{matches.map(deal => <tr className={deal.id === selected?.id ? 'selected' : ''} key={deal.id}>
          <td><button className="text-button" aria-pressed={deal.id === selected?.id} onClick={() => setChosen(deal.id)}>{deal.brand}</button></td><td>{deal.agency || '—'}</td><td>{showDate(due(deal))}</td><td>{money(balance(deal), deal.currency)}</td><td><Badge tone={status(deal, asOf) === 'Overdue' ? 'amber' : 'mint'}>{status(deal, asOf)}</Badge></td>
        </tr>)}</tbody></table></div> : <Empty>No collaborations match these filters.</Empty>}
      </Panel>
      <Panel title="Deal details" className="detail" action={<span className="section-icon"><FileText size={17} /></span>}>
        {selected ? <div className="detail-body"><h3>{selected.brand}</h3><p>{selected.agency || 'Direct collaboration'}</p>
          <Readout name="Due date" value={showDate(due(selected))} /><Readout name="Terms" value={selected.days + ' days · ' + selected.terms} /><Readout name="Gross amount" value={money(gross(selected), unit)} /><Readout name="Outstanding" value={money(balance(selected), unit)} />
          {!!selected.draft && <details><summary>Review follow-up draft</summary><blockquote>{selected.draft}</blockquote></details>}
          <div className="filters"><Link className="button" to={base + '/' + selected.id}>Open deal</Link>{!sample && balance(selected) > 0 && <Link className="button primary" to={base + '/' + selected.id + '/payments/new'}>Record payment</Link>}</div>
        </div> : <Empty>Choose a collaboration to view its details.</Empty>}
      </Panel>
    </div>
    <Panel title="Monthly net receipts" subtitle={unit + ' · Last six months · Current month to date'}><Chart points={inCurrency.length ? points : []} format={amount => money(amount, unit)} name="Monthly net receipts" /></Panel>
    {section === 'planning' && <Panel title="Receipt scenario" subtitle="Uses the mean net receipts from the previous five complete months."><div className="form-grid">
      <Field label="Projection months"><input type="number" min="1" max="24" value={horizon} onChange={e => setHorizon(Math.max(1, Math.min(24, e.target.valueAsNumber || 1)))} /></Field>
      <Field label="Receipt change (%)"><input type="number" min="-100" max="500" value={assumption} onChange={e => setAssumption(Math.max(-100, Math.min(500, e.target.valueAsNumber || 0)))} /></Field>
    </div><Readout name="Projected net receipts" value={money(Math.round(baseline * horizon * (1 + assumption / 100)), unit)} /></Panel>}
  </>;
}

function DealForm({ draftDeal, sample = false, followup = false }: { draftDeal: Deal; sample?: boolean; followup?: boolean }) {
  const { save, navigate, tell } = useApp();
  const [draft, setDraft] = useState(draftDeal);
  const [amount, setAmount] = useState(draftDeal.net ? String(draftDeal.net / 100) : '');
  const field = (key: 'brand' | 'agency' | 'email' | 'date', label: string, type = 'text') => <Field label={label}><input required={key === 'brand' || key === 'date'} type={type} value={draft[key]} onChange={e => setDraft({ ...draft, [key]: e.target.value })} /></Field>;
  async function submit(e: FormEvent) {
    e.preventDefault();
    const deal = { ...draft, net: Math.round(Number(amount) * 100), id: draft.id || crypto.randomUUID() };
    if (!deal.brand.trim() || !Number.isSafeInteger(deal.net) || deal.net <= 0) return tell('Enter a brand and a positive contract amount.');
    if (deal.net !== draftDeal.net || deal.tax !== draftDeal.tax || deal.currency !== draftDeal.currency) {
      if (draftDeal.payments.length) return tell('Amounts and currency are locked while receipts exist.');
    }
    if (await save(current => ({ ...current, deals: [...current.deals.filter(old => old.id !== deal.id), deal] }), 'Deal saved.')) navigate(base);
  }
  const template = () => 'Hi ' + (draft.agency || draft.brand) + ',\n\nCould you confirm the expected payment date for the ' + money(balance(draftDeal), draft.currency) + ' outstanding on the ' + draft.brand + ' collaboration? The payment due date was ' + showDate(due(draftDeal)) + '.\n\nThank you.';
  return <><Heading title={draft.id ? draft.brand : 'Add brand deal'} subtitle={sample ? 'Sample collaboration' : 'Contract, due date and collection details.'}><Link className="button" to={base}>Back to deals</Link></Heading>
    <Panel title="Collaboration terms">
      <form className="form-grid" onSubmit={submit}><fieldset disabled={sample} className="form-grid">
        {field('brand','Brand')}{field('agency','Agency')}{field('email','Agency email','email')}{field('date','Anchor date','date')}
        <Field label="Term basis"><select value={draft.terms} onChange={e => setDraft({ ...draft, terms: e.target.value })}>{['Invoice date','Delivery date','Agreed date'].map(item => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Payment terms (days)"><input type="number" min="0" max="730" required value={draft.days} onChange={e => setDraft({ ...draft, days: Number(e.target.value) })} /></Field>
        <Field label="Net contract amount"><input type="number" step=".01" min=".01" max="100000000" value={amount} required disabled={!!draft.payments.length} onChange={e => setAmount(e.target.value)} /></Field>
        <Field label="Tax rate (%)"><input type="number" min="0" max="100" step=".01" required value={draft.tax} disabled={!!draft.payments.length} onChange={e => setDraft({ ...draft, tax: Number(e.target.value) })} /></Field>
        <Field label="Currency"><select value={draft.currency} disabled={!!draft.payments.length} onChange={e => setDraft({ ...draft, currency: e.target.value })}>{['INR','USD','EUR','GBP','AUD','CAD','JPY','AED'].map(item => <option key={item}>{item}</option>)}</select></Field>
        <div><Readout name="Gross contract amount" value={money(gross({ ...draft, net: Math.round((Number(amount) || 0) * 100) }), draft.currency)} />{draft.date && <Readout name="Due date" value={showDate(due(draft))} />}</div>
        {!!draft.id && <div className="full-field"><details open={followup || !!draft.draft}><summary>Agency follow-up draft</summary><Field label="Draft text"><textarea rows={5} value={draft.draft} onChange={e => setDraft({ ...draft, draft: e.target.value })} /></Field><button type="button" className="button" onClick={() => setDraft({ ...draft, draft: template() })}>Prepare draft</button></details></div>}
      </fieldset>{!sample && <div className="form-actions"><button className="button primary">Save deal</button></div>}</form>
    </Panel>
    {!!draftDeal.id && <Panel title="Payment ledger" action={!sample && balance(draftDeal) > 0 && <Link className="button primary" to={base + '/' + draftDeal.id + '/payments/new'}><Plus size={16} /> Record payment</Link>}>
      <Readout name="Gross outstanding" value={money(balance(draftDeal), draftDeal.currency)} />
      {draftDeal.payments.length ? <div className="table-wrap"><table><thead><tr><th>Date</th><th>Reference</th><th>Amount</th></tr></thead><tbody>{draftDeal.payments.map(item => <tr key={item.id}><td>{showDate(item.at)}</td><td>{item.reference}</td><td>{money(item.amount, draftDeal.currency)}</td></tr>)}</tbody></table></div> : <Empty>No payments recorded.</Empty>}
    </Panel>}
  </>;
}

function PaymentForm({ deal }: { deal: Deal }) {
  const { workspace, save, navigate, tell } = useApp();
  const today = todayFor(workspace.persona.timezone);
  const [amount, setAmount] = useState('');
  const [at, setAt] = useState(today);
  const [reference, setReference] = useState('');
  const value = Math.round(Number(amount || '0') * 100);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const normalized = reference.trim();
    if (!normalized || !Number.isSafeInteger(value) || value <= 0 || value > balance(deal)) return tell('Enter a reference and an amount within the outstanding balance.');
    const receipt: Payment = { id: crypto.randomUUID(), at, reference: normalized, amount: value };
    const saved = await save(current => {
      const fresh = current.deals.find(item => item.id === deal.id);
      if (!fresh || value > balance(fresh)) throw Error('The outstanding balance has changed.');
      if (fresh.payments.some(item => item.reference.toLowerCase() === normalized.toLowerCase())) throw Error('This payment reference already exists.');
      return { ...current, deals: current.deals.map(item => item.id === deal.id ? { ...item, payments: [...item.payments, receipt] } : item) };
    }, 'Payment recorded.');
    if (saved) navigate(base + '/' + deal.id);
  }
  return <><Heading title="Record payment" subtitle={deal.brand + ' · ' + deal.currency}><Link className="button" to={base + '/' + deal.id}>Back to deal</Link></Heading><Panel title="Receipt details" action={<CalendarDays size={18} />}>
    <form className="form-grid" onSubmit={submit}>
      <Field label={'Gross receipt (' + deal.currency + ')'}><input type="number" min=".01" max={balance(deal) / 100} step=".01" value={amount} required onChange={e => setAmount(e.target.value)} /></Field>
      <Field label="Effective date"><input type="date" max={today} value={at} required onChange={e => setAt(e.target.value)} /></Field>
      <Field label="Payment reference"><input value={reference} required maxLength={120} onChange={e => setReference(e.target.value)} /></Field>
      <Readout name="Outstanding after receipt" value={money(balance(deal) - value, deal.currency)} />
      <div className="form-actions"><button className="button primary">Confirm payment</button></div>
    </form>
  </Panel></>;
}

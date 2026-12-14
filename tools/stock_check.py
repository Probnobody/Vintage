"""Read the local event log before selecting inventory. No network or marketplace writes."""
import csv
from datetime import date
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
LOG = ROOT / 'Private HWV Briefings' / 'Stock history.csv'


def stock(path=LOG):
    """Preserve old listing aliases. A refund or delivery never releases stock."""
    latest, owners, history = {}, {}, []
    with path.open(encoding='utf-8-sig', newline='') as src:
        for row in csv.DictReader(src):
            sku = row['SKU'].strip().upper()
            state = row['State'].strip().upper()
            if not sku or not state or not row['Next action'].strip():
                raise ValueError('Missing SKU, state or evidence')
            when = date.fromisoformat(row['Recorded'])
            if row['Due']:
                date.fromisoformat(row['Due'])
            prior = latest.get(sku)
            if prior and when < date.fromisoformat(prior['Recorded']):
                raise ValueError('Out-of-order event for ' + sku)
            if state == 'CLEARED' and (not prior or prior['State'] != 'INSPECTED AND APPROVED'):
                raise ValueError('Inspection and explicit approval required for ' + sku)
            row.update(SKU=sku, State=state)
            latest[sku] = row
            history.append(row)
            for key in (sku, row['eBay'].strip(), row['Facebook'].strip().rstrip('/')):
                if key and owners.setdefault(key, sku) != sku:
                    raise ValueError('Conflicting item identity for ' + key)
    if not history:
        raise ValueError('No stock history. Reconcile seller records first.')
    return latest, {k: latest[s] for k, s in owners.items() if latest[s]['State'] != 'CLEARED'}


def alerts(latest):
    return [f"{r['Due'] or 'Check date'} | {r['SKU']} | {r['Item']} | {r['State']} | {r['Next action']}"
            for r in sorted(latest.values(), key=lambda r: r['Due'] or '9999')
            if r['State'].startswith('RETURN') or r['Due']]


def check(path):
    latest, blocked = stock()
    print(*alerts(latest), sep='\n')
    count = 0
    with path.open(encoding='utf-8-sig', newline='') as src:
        for row in csv.DictReader(src):
            item = (row.get('Item number') or row.get('eBay ID') or '').strip()
            sku = (row.get('Custom label (SKU)') or row.get('SKU') or '').strip().upper()
            if not item and not sku:
                raise ValueError('Unidentified row. Check report format.')
            conflict = blocked.get(item) or blocked.get(sku)
            if conflict:
                count += 1
                print('EXCLUDE', item, conflict['SKU'], conflict['State'], conflict['Item'])
    print(count, 'blocked rows. Check current orders, returns and physical stock separately.')
    return int(bool(count))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('Supply one eBay active report or Shopify reconciliation CSV.')
    sys.exit(check(Path(sys.argv[1])))

# Ahorro para Miguel según pida cada semana o cada dos semanas → grafica-frecuencia.png y cifras.json
import json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
D = '/home/user/ferjusanz-app/docs/colegios/jcmadrid/'
kg = {'Mandarina': 6.085, 'Plátano': 6.592, 'Naranja': 12}          # por colegio y pedido (lo que pide ahora)
ahora = {'Mandarina': 2.15, 'Plátano': 1.55, 'Naranja': 1.45}
nos = {'Mandarina': 1.85, 'Plátano': 1.40, 'Naranja': 1.25}
COLEGIOS, SEMANAS = 13, 22                                          # del 11 de enero a final de curso
p_ahora = round(COLEGIOS * sum(kg[f] * ahora[f] for f in kg), 2)
p_nos = round(COLEGIOS * sum(kg[f] * nos[f] for f in kg), 2)
assert (p_ahora, p_nos) == (529.10, 461.32), (p_ahora, p_nos)
esc = {'Cada semana': SEMANAS, 'Cada dos semanas': SEMANAS // 2}
c = {'pedido_ahora': p_ahora, 'pedido_nos': p_nos, 'ahorro_pedido': round(p_ahora - p_nos, 2), 'semanas': SEMANAS,
     'escenarios': {k: {'pedidos': n, 'ahora': round(p_ahora * n, 2), 'nos': round(p_nos * n, 2), 'ahorro': round((p_ahora - p_nos) * n, 2)} for k, n in esc.items()}}
extra = round(COLEGIOS * kg['Mandarina'] * (nos['Mandarina'] - 1.60), 2)  # mandarina desde 1,60
c['ahorro_pedido_160'] = round(c['ahorro_pedido'] + extra, 2)
for k, v in c['escenarios'].items(): v['ahorro_160'] = round(c['ahorro_pedido_160'] * v['pedidos'], 2)
json.dump(c, open(D + 'cifras-frecuencia.json', 'w'), ensure_ascii=False, indent=1)
def eur(x): return f"{x:,.0f} €".replace(',', '.')
fig, ax = plt.subplots(figsize=(8, 4.2), dpi=200)
xs = range(len(esc)); w = .36
for i, (k, v) in enumerate(c['escenarios'].items()):
    a = ax.bar(i - w/2 - .01, v['ahora'], w, color='#257de0', label='Lo que paga ahora' if i == 0 else None)
    b = ax.bar(i + w/2 + .01, v['nos'], w, color='#f47230', label='Con Ferjusanz' if i == 0 else None)
    ax.text(i - w/2, v['ahora'], eur(v['ahora']), ha='center', va='bottom', fontsize=10, color='#333')
    ax.text(i + w/2, v['nos'], eur(v['nos']), ha='center', va='bottom', fontsize=10, color='#333')
ax.set_xticks(list(xs)); ax.set_xticklabels([f"{k} ({v['pedidos']} pedidos)\nAhorro: {eur(v['ahorro'])}" for k, v in c['escenarios'].items()], fontsize=12, color='#1f5f2e', fontweight='bold')
ax.set_ylim(0, c['escenarios']['Cada semana']['ahora'] * 1.12)
for s in ('top', 'right', 'left'): ax.spines[s].set_visible(False)
ax.set_yticks([]); ax.legend(frameon=False, loc='upper right', bbox_to_anchor=(1, 1.02), fontsize=10)
ax.set_title('Gasto en fruta de los 13 colegios hasta final de curso', fontsize=13, color='#1f5f2e', loc='left')
plt.tight_layout(); plt.subplots_adjust(bottom=.18); plt.savefig(D + 'grafica-frecuencia.png'); print(json.dumps(c, ensure_ascii=False))

"""Bangun file data untuk aplikasi dari artefak capstone asli.

Input  : ../src/ai-service/{dataset_final_modelling_clean.csv, models/*}
Output : public/data/model.json      bobot model (dijalankan di JS, tanpa TensorFlow)
         public/data/regions.json statistik per provinsi/kota/bulan untuk form dan peta
Jalankan: python3 scripts/build-data.py
"""
import json, zipfile, io, sys
import numpy as np, pandas as pd, h5py
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / 'src' / 'ai-service'
KERAS = SRC / 'models' / 'disaster_risk_high_alert_model.keras'
META = json.loads((SRC / 'models' / 'disaster_risk_high_alert_metadata.json').read_text())
NUM = META['features']['numerical']

# ── 1. Model -> JSON ──────────────────────────────────────────────────────────
z = zipfile.ZipFile(KERAS)
h5 = h5py.File(io.BytesIO(z.read('model.weights.h5')), 'r')
g = lambda n, i: np.array(h5[f'/layers/{n}/vars/{i}'], dtype=np.float64)
vocab = lambda p: [x.rstrip('\n') for x in z.read(p).decode('utf-8').split('\n') if x != '' or False]
prov = z.read('assets/layers/string_lookup/vocabulary.txt').decode().split('\n')
city = z.read('assets/layers/string_lookup_1/vocabulary.txt').decode().split('\n')
prov = [p for p in prov if p != ''] ; city = [c for c in city if c != '']
r = lambda a: np.round(a, 6).tolist()
model = {
  'features': NUM,
  'threshold_selected': META['selected_threshold'],
  'threshold_f1': META['best_validation_f1_threshold']['threshold'],
  'norm': {'mean': r(g('normalization', 0)), 'var': r(g('normalization', 1))},
  'provinces': prov, 'cities': city,
  'prov_emb': r(g('embedding', 0)), 'city_emb': r(g('embedding_1', 0)),
  'layers': [{'w': r(g(n, 0)), 'b': r(g(n, 1))} for n in ('dense', 'dense_1', 'dense_2', 'dense_3')],
}
(ROOT / 'public/data/model.json').write_text(json.dumps(model, separators=(',', ':')))

# ── 2. Data wilayah ───────────────────────────────────────────────────────────
d = pd.read_csv(SRC / 'dataset_final_modelling_clean.csv')
d['hi'] = d.risk_score > 0.35
cols = ['curah_hujan_mm','suhu_rata2_c','suhu_max_c','suhu_min_c','kelembaban_persen','hujan_akumulasi_7d_mm','hari_kering_berturut']
CENTROID = {  # titik perkiraan pusat provinsi (lat, lng), untuk peta ringkasan
 'ACEH':(4.7,96.8),'BALI':(-8.35,115.1),'BANTEN':(-6.45,106.15),'BENGKULU':(-3.8,102.3),'GORONTALO':(0.7,122.4),
 'JAMBI':(-1.6,103.6),'JAWA BARAT':(-6.9,107.6),'JAWA TENGAH':(-7.15,110.2),'JAWA TIMUR':(-7.7,112.6),
 'KALIMANTAN BARAT':(0.0,110.5),'KALIMANTAN SELATAN':(-3.1,115.3),'KALIMANTAN TENGAH':(-1.7,113.4),
 'KALIMANTAN TIMUR':(0.5,116.4),'KEPULAUAN RIAU':(2.5,107.5),'LAMPUNG':(-4.9,105.1),'MALUKU':(-3.2,129.5),
 'MALUKU UTARA':(1.6,127.9),'NUSA TENGGARA BARAT':(-8.65,117.4),'NUSA TENGGARA TIMUR':(-9.6,121.0),
 'PAPUA':(-4.3,138.1),'PAPUA BARAT':(-1.3,132.5),'RIAU':(0.5,101.8),'SULAWESI BARAT':(-2.5,119.4),
 'SULAWESI SELATAN':(-3.8,120.0),'SULAWESI TENGAH':(-1.4,121.4),'SULAWESI TENGGARA':(-4.1,122.0),
 'SULAWESI UTARA':(1.0,124.8),'SUMATERA BARAT':(-0.8,100.4),'SUMATERA SELATAN':(-3.1,104.2),'SUMATERA UTARA':(2.0,99.0)}
assert set(d.province.unique()) <= set(CENTROID), set(d.province.unique()) - set(CENTROID)

def agg(df):
    return {c: round(float(df[c].mean()), 2) for c in cols}

provs = {}
for p, dp in d.groupby('province'):
    cities = {}
    for c, dc in dp.groupby('city'):
        months = {int(m): {**agg(dm), 'n': int(len(dm))} for m, dm in dc.groupby('month')}
        cities[c] = {
            'freq': int(round(dc.freq_bencana.median())),
            'n': int(len(dc)),
            'hi': round(float(dc.hi.mean()), 3),
            'avg': agg(dc),
            'months': months,
        }
    city_freq = dp.groupby('city').freq_bencana.median()
    provs[p] = {
        'lat': CENTROID[p][0], 'lng': CENTROID[p][1],
        'n': int(len(dp)), 'hi': round(float(dp.hi.mean()), 3),
        'freq_total': int(city_freq.sum()),
        'cities': cities,
    }
out = {
  'rows': int(len(d)), 'provinces': len(provs), 'cities': int(d.city.nunique()),
  'hi_share': round(float(d.hi.mean()), 4),
  'metrics': {k: META[k] for k in ('majority_baseline_accuracy','split_sizes','class_distribution','test_metrics_selected_threshold','test_metrics_best_f1_threshold','selected_threshold')},
  'f1_threshold': META['best_validation_f1_threshold']['threshold'],
  'data': provs,
}
(ROOT / 'public/data/regions.json').write_text(json.dumps(out, separators=(',', ':'), ensure_ascii=False))
print('ok', len(prov), len(city), 'model kb', round((ROOT/'public/data/model.json').stat().st_size/1024), 'regions kb', round((ROOT/'public/data/regions.json').stat().st_size/1024))

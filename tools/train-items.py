"""Train the small on-device profile generator for turned miniature objects.
Run from the repo root with OPENBLAS_NUM_THREADS=1 python tools/train-items.py.
"""
import numpy as np, json
from sklearn.neural_network import MLPRegressor
rng=np.random.default_rng(1432)
# Vases, coffee mugs, perfume bottles, lamp shades, jam jars, tea tins,
# flower pots and candle holders. Radii sampled along the turning axis.
profiles=np.array([
 [10,9,7,7,11,17,20,19,14,10],
 [20,20,20,20,20,20,19,18,16,14],
 [8,8,8,15,21,22,22,20,17,15],
 [13,14,15,16,17,18,19,20,21,22],
 [15,14,16,19,19,19,19,19,18,16],
 [18,18,18,18,18,18,18,18,18,18],
 [21,21,20,19,18,17,16,15,14,13],
 [19,20,20,19,18,17,15,14,12,12]
])
x=rng.uniform(-1,1,(8000,14))
x[:,:8]=np.eye(8)[np.arange(len(x))%8]
t=np.linspace(0,1,48)
anchors=x[:,:8]@profiles
z=x[:,8:]
y=np.array([np.interp(t,np.linspace(0,1,10),a) for a in anchors])
y+=z[:,0:1]*1.6+z[:,1:2]*(t-.5)*4+z[:,2:3]*np.sin(t*np.pi)*2.2+z[:,3:4]*np.cos(t*np.pi*2)
y+=np.sin(2*np.pi*t*(2+z[:,4:5]))*z[:,5:6]*.75
model=MLPRegressor(hidden_layer_sizes=(48,36),activation='tanh',random_state=7,max_iter=180,learning_rate_init=.003,tol=.0000005)
model.fit(x,(y-15)/10)
print('fit',model.score(x,(y-15)/10))
weights=[[w.round(6).tolist(),b.round(6).tolist()] for w,b in zip(model.coefs_,model.intercepts_)]
with open('item-model.js','w') as f:f.write('window.itemModel='+json.dumps(weights,separators=(',',':'))+';\n')

"""Offline training for the small conditional depth generator used by plush.js.
Run with OPENBLAS_NUM_THREADS=1 python tools/train-plush.py. No user data."""
import numpy as np, json, base64
from sklearn.decomposition import PCA
from sklearn.neural_network import MLPRegressor
rng=np.random.default_rng(411)
# Half reliefs. Rounded bear, cat, rabbit, pup, seal, cub, axolotl, chick.
Y,X=np.mgrid[0:64,0:32].astype('f')
def plush(z):
    species=z[:8].argmax()
    a,b,c,d,e,f=z[8:]
    def egg(x,y,w,h,depth,angle=0):
        u,v=X-x,Y-y
        C,S=np.cos(angle),np.sin(angle)
        return (1-((u*C+v*S)/w)**2-((v*C-u*S)/h)**2)*depth
    face=egg(0,28,20+a*2,16+b*2,15)
    body=egg(0,44,15+c*2,14+d,11)
    foot=egg(10,55,6+e,5,9,.25)
    arm=egg(15+c,44+d,5,8,8,.45*f)
    ear=[egg(15,15,7+e,7+f,9),egg(14,15,6+e,10+f,9,-.45),
        egg(9,14,5+e,13+f,8,-.22),egg(20,26,6,12+e,11,-.32),
        egg(21,43,9,4,6,.6),egg(16,17,6,6,8),
        np.maximum.reduce([egg(21,21+7*i,7,3.5,6,(i-1)*.5) for i in range(3)]),
        egg(3,12,3,6,5,.4)][species]
    if species==4:body=egg(0,43,18+c,16,12)
    if species==5:ear=np.maximum(ear,egg(0,13,5,6,7))
    return np.clip(np.maximum.reduce([body,face,foot,arm,ear]),-3,None).ravel()
z=rng.uniform(-1,1,(7200,14)).astype('f')
z[:,:8]=np.eye(8)[np.arange(len(z))%8]
data=np.array([plush(x) for x in z])
p=PCA(36,random_state=1,svd_solver='randomized')
y=p.fit_transform(data)/50
m=MLPRegressor(hidden_layer_sizes=(72,64),activation='relu',batch_size=128,learning_rate_init=.004,max_iter=135,tol=.000001,random_state=4).fit(z,y)
print('variance',p.explained_variance_ratio_.sum(),'fit',m.score(z,y))
def pack(a):
    k=float(np.max(abs(a)))/32767
    return [k,base64.b64encode(np.rint(a/k).astype('<i2').tobytes()).decode()]
layers=[[pack(w),pack(b)] for w,b in zip(m.coefs_+[p.components_*50],m.intercepts_+[p.mean_])]
with open('plush-model.js','w') as out:out.write('window.plushModel='+json.dumps(layers)+';\n')

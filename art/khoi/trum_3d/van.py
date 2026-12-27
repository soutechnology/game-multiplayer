import sys,importlib; mo,a,k=sys.argv[1:4]; sys.argv=['x']; B=importlib.import_module(mo); import numpy as np
f,T=B.HAM[a]
for t in np.linspace(0,T,int(k)): B.n.dat(f(float(t)),B.CHAM.get(a)); print('V',a,round(float(t),2),{b:tuple(round(x) for x in v) for b,v in B.n.cotay.items()},{b:round(x,3) for b,x in B.n.hut.items() if x>.004})

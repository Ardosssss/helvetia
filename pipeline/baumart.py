"""Nadel- oder Laubbaum: Prüfung der Baumart im Spiel (r/*.trz) an Bäumen mit bekannter Art in OpenStreetMap (leaf_type, genus, species). Grundlage für trArt in src/c_zone.js.
Anteil Nadelbäume je Höhenstufe, getrennt nach der bisherigen Angabe im Spiel, nur frei stehende Bäume (unter 5 auf 30 x 30 m).
Aufruf: PBF=auszug.osm.pbf TRZ=ordner_mit_trz REG=ordner_mit_r-json python3 baumart.py"""
import sys,os,math,zlib,json,base64,collections,numpy as np,osmium
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); sys.path.insert(0,os.path.join(ROOT,'pipeline'))
from geo import wx,wz,REG
from baeume_osm_regeln import nadel
from scipy.spatial import cKDTree
import baeume_ch as B
B.MISCH=os.path.join(ROOT,'data','baum','wald','waldmischungsgrad_2056.tif')
TR=os.environ['TRZ']; RJ=os.environ.get('REG',os.path.join(ROOT,'data','portale','r')); NL=321
def dem(ix,iz):
    d=json.load(open(f'{RJ}/{ix}_{iz}.json')); raw=np.frombuffer(base64.b64decode(d['dem']),np.uint8); out=np.zeros(NL*NL); p=0
    def nx():
        nonlocal p
        u=s=0
        while True:
            b=int(raw[p]); p+=1; u|=(b&127)<<s; s+=7
            if not b&128: break
        return (u>>1)^-(u&1)
    z0=0
    for r in range(NL):
        v=0
        for k in range(NL):
            v+=nx(); 
            if k==0: z0=v
            out[r*NL+k]=v/10
    return out.reshape(NL,NL)
def lies(f):
    raw=zlib.decompress(open(f,'rb').read()); h=np.frombuffer(raw,'<u4',2); nC=int(h[1]); dr=np.frombuffer(raw,'<u4',nC*4,8).reshape(nC,4); U=np.frombuffer(raw,'<u2',offset=8+nC*16).reshape(-1,3); P=np.zeros((len(U),2)); K=np.zeros(len(U),int)
    for ck,n,off,_ in dr:
        ci,cj,o=int(ck)&255,int(ck)>>8,int(off)//3; gx=np.minimum(39,U[o:o+n,0]//40).astype(int); gz=np.minimum(39,U[o:o+n,1]//40).astype(int); G=np.zeros((42,42),int); np.add.at(G,(gz+1,gx+1),1)
        K[o:o+n]=sum(G[gz+1+a,gx+1+b] for a in(-1,0,1) for b in(-1,0,1)); P[o:o+n,0]=ci*400+U[o:o+n,0]/4; P[o:o+n,1]=cj*400+U[o:o+n,1]/4
    return P,U[:,2],K
if __name__=='__main__':
    osm=collections.defaultdict(list)
    for o in osmium.FileProcessor(os.environ['PBF'],osmium.osm.NODE).with_filter(osmium.filter.TagFilter(('natural','tree'))):
        t={k:v for k,v in o.tags}
        if not ('leaf_type' in t or 'genus' in t or 'species' in t or 'taxon' in t): continue
        x,z=wx(o.location.lon),wz(o.location.lat); osm[(math.floor(x/REG),math.floor(z/REG))].append((x,z,nadel(t)))
    R=[]; A=[]
    for (ix,iz),L in osm.items():
        f=f'{TR}/{ix}_{iz}.trz'
        if not os.path.exists(f) or os.path.getsize(f)<100: continue
        P,V,K=lies(f); D=dem(ix,iz); hm=D[np.minimum(320,np.round(P[:,1]/25).astype(int)),np.minimum(320,np.round(P[:,0]/25).astype(int))]; P=P+[ix*REG,iz*REG]; la=B.laubanteil(P[:,0],P[:,1]); A.append(np.stack([V>>14&1,hm,K,la,np.full(len(V),ix),np.full(len(V),iz)],1))
        T=cKDTree(P); L=np.array(L); d,i=T.query(L[:,:2]); ok=d<3.5
        for a,j in zip(L[ok,2],i[ok]): R.append((a,V[j]>>14&1,(V[j]&255)/4,(V[j]>>8&63)/4,K[j],la[j],hm[j],ix,iz))
    R=np.array(R); A=np.concatenate(A); print(len(R),len(A))
    for a,b in ((0,3),(3,5),(5,7),(7,10),(10,14),(14,99)):
        m=(A[:,2]>=a)&(A[:,2]<b); print('Dichte',a,b,int(m.sum()),'ohne LFI %.2f'%np.isnan(A[m,3]).mean())
    for lo,hi in ((150,400),(400,500),(500,650),(650,800),(800,900),(900,1000),(1000,1100),(1100,1200),(1200,1400),(1400,1800),(1800,2500)):
        for s in (0,1):
            m=(R[:,6]>=lo)&(R[:,6]<hi)&(R[:,4]<5)&(R[:,1]==s)
            if m.sum(): 
                rg=collections.defaultdict(list)
                for r in R[m]: rg[r[7],r[8]].append(r[0])
                print(lo,hi,'Spiel','LN'[s],int(m.sum()),'N in OSM %.3f'%R[m,0].mean(),'Regionsmittel %.3f'%np.mean([np.mean(v) for v in rg.values()]),len(rg))

    for lo,hi in ((150,400),(400,500),(500,650),(650,800),(800,1000),(1000,1200),(1200,1400),(1400,1800),(1800,2500)):
        m=(A[:,1]>=lo)&(A[:,1]<hi); o=m&(A[:,2]<5); w=m&(A[:,2]>=7)&~np.isnan(A[:,3]); print('alle',lo,hi,int(o.sum()),'offen Nadel im Spiel %.2f'%A[o,0].mean(),'im Wald (LFI) %.2f'%(1-A[w,3].mean()))

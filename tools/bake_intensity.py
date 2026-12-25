"""LiDAR return brightness of the bare ground -> data-raw/intensity.npz (0.5 m). Asphalt and brick are dark, grass is bright."""
from common import *; import glob,laspy; from concurrent.futures import ProcessPoolExecutor
R=.5; W=int((X1-X0)/R); H=int((Z1-Z0)/R)
def f(p):
    l=laspy.read(p); c=np.asarray(l.classification); m=np.isin(c,(2,17,18))&(np.asarray(l.return_number)==1)&(np.asarray(l.number_of_returns)==1); m&=c!=18
    x,z=from_utm(np.asarray(l.x)[m],np.asarray(l.y)[m]); v=np.asarray(l.intensity)[m].astype('f8'); i,j=((z-Z0)/R).astype(int),((x-X0)/R).astype(int); k=(i>=0)&(j>=0)&(i<H)&(j<W)
    s=np.zeros((H,W)); n=np.zeros((H,W)); np.add.at(s,(i[k],j[k]),v[k]); np.add.at(n,(i[k],j[k]),1); return s,n
if __name__=='__main__':
    with ProcessPoolExecutor(3) as p: r=list(p.map(f,glob.glob(RAW+'/lidar-2025/*.laz')))
    s=sum(a for a,_ in r); n=sum(a for _,a in r); a=np.where(n>0,s/np.maximum(n,1),np.nan); np.savez_compressed(RAW+'/intensity.npz',a=a.astype('f4'))
    print(a.shape,'filled',np.isfinite(a).mean().round(2),'pct',np.nanpercentile(a,[1,5,25,50,75,95,99]))

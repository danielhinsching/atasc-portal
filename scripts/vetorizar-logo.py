import cv2, numpy as np
im=cv2.imread('/home/claude/atasc-portal/public/logo-atasc.png',cv2.IMREAD_UNCHANGED)
S=4
im=cv2.resize(im,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
a=im[:,:,3]; bgr=im[:,:,:3].astype(int)
# paleta: amostra
def col(x,y): return tuple(int(v) for v in cv2.cvtColor(np.uint8([[im[y*S,x*S,:3]]]),cv2.COLOR_BGR2RGB)[0,0])
#print('verde',col(300,200),'verde2',col(60,420),'cinza',col(320,455),'branco',col(250,365),'preto',col(320,5))
pal={'preto':(0,0,0),'verde':(38,110,30),'claro':(249,249,249)}
names=list(pal); P=np.array([pal[n][::-1] for n in names])
d=((bgr[:,:,None,:]-P[None,None])**2).sum(3); lab=d.argmin(2)
opaque=(a>127).astype(np.uint8)
def paths(mask,eps):
    m=(mask>0).astype(np.uint8)*255
    m=cv2.GaussianBlur(m,(0,0),1.6); m=(m>127).astype(np.uint8)
    cs,h=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    out=[]
    for c in cs:
        if cv2.contourArea(c)<30*S: continue
        ap=cv2.approxPolyDP(c,eps,True)[:,0,:]/S
        out.append('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in ap)+'Z')
    return ''.join(out)
W,H=im.shape[1]//S,im.shape[0]//S
fills={'preto':'#000','verde':'#266e1e','claro':'#f9f9f9'}
k=np.ones((3,3),np.uint8)
svg=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="ATASC"><title>ATASC</title>']
svg.append(f'<path fill="#000" fill-rule="evenodd" d="{paths(opaque,2.2)}"/>')
for n in ['verde','claro']:
    m=((lab==names.index(n))&(opaque>0)).astype(np.uint8)
    m=cv2.dilate(m,k,iterations=1)  # cobre a costura com o preto
    svg.append(f'<path fill="{fills[n]}" fill-rule="evenodd" d="{paths(m,2.2)}"/>')
svg.append('</svg>')
open('logo-atasc.svg','w').write(''.join(svg)); print(len(''.join(svg)))

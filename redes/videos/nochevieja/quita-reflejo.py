# Quita el reflejo blanco de la tarrina de uvas (Drive, IMG-20261229-WA0106 = tarrina.jpg) copiando uvas de al lado de la misma foto.
import cv2,numpy as np,sys
S=sys.argv[1];im=cv2.imread(S+'/tarrina.jpg');h,w=im.shape[:2]
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
z=np.zeros((h,w),np.uint8);cv2.fillPoly(z,[np.array([[545,470],[660,470],[660,700],[600,700],[520,860],[420,985],[385,985],[400,860],[440,700],[500,590]])],255)
m=((hsv[...,2]>195)&(hsv[...,1]<95)).astype(np.uint8)*255&z
m=cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8)),np.ones((13,13),np.uint8))
out=im.copy();abajo=m.copy();abajo[:895]=0;m[895:]=0
for dx,dy,reg in((-165,5,slice(0,590)),(-235,60,slice(590,w))):
    mm=np.zeros_like(m);mm[:,reg]=m[:,reg]
    src=cv2.warpAffine(im,np.float32([[1,0,-dx],[0,1,-dy]]),(w,h))
    a=cv2.GaussianBlur(mm,(0,0),4)[...,None]/255.
    out=(src*a+out*(1-a)).astype(np.uint8)
out=cv2.inpaint(out,abajo,7,cv2.INPAINT_TELEA)
# Uvas enteras encima de los remiendos: (centro y radios de la uva buena) -> (dónde va, giro)
def uva(de,r,a,giro,k=1.):
    global out
    M=cv2.getRotationMatrix2D(de,giro,k);M[:,2]+=np.float32(a)-np.float32(de)
    e=np.zeros((h,w),np.uint8);cv2.ellipse(e,de,r,0,0,360,255,-1)
    src=cv2.warpAffine(im,M,(w,h),flags=cv2.INTER_CUBIC);e=cv2.warpAffine(e,M,(w,h))
    sombra=cv2.GaussianBlur(cv2.dilate(e,np.ones((5,5),np.uint8)),(0,0),5)[...,None]/255.*(.35 if giro else 0)
    f=cv2.GaussianBlur(e,(0,0),1.2)[...,None]/255.
    out=((out*(1-sombra))*(1-f)+src*f).astype(np.uint8)
A,B,C,D=((363,768),(49,47)),((463,482),(49,50)),((538,1040),(41,45)),((399,975),(47,56))
uva(*B,(612,505),200);uva(*C,(606,612),150);uva(*A,(596,690),75);uva(*A,(530,760),200,1.05)
uva(*B,(437,872),130,1.05);uva(*C,(492,905),260,.95)
uva((567,898),(48,40),(567,898),0);uva(*D,D[0],0)
out=cv2.resize(out,None,fx=2,fy=2,interpolation=cv2.INTER_LANCZOS4)
out=cv2.addWeighted(out,1.6,cv2.GaussianBlur(out,(0,0),3),-.6,0)
cv2.imwrite(S+'/tarrina2.jpg',out,[1,95])

// Offline panoramic cloud atlas. g++ -O3 -fopenmp art/clouds.cpp -o /tmp/clouds
// /tmp/clouds | convert -size 6480x1080 -depth 8 rgba:- public/clouds.png
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <algorithm>
using namespace std;
float random01(){return rand()/float(RAND_MAX);}
float ns[128*128*128];
float mix(float a,float b,float t){return a+(b-a)*t;}
float sm(float t){return t*t*(3-2*t);}
float noise(float x, float y, float z){
  x+=512;y+=512;z+=512;
  int a=floor(x),b=floor(y),c=floor(z); x=sm(x-a);y=sm(y-b);z=sm(z-c);
  int l=a&127,r=(a+1)&127,d=(b&127)*128,u=((b+1)&127)*128;
  float *f=ns+(c&127)*16384,*g=ns+((c+1)&127)*16384;
  return mix(mix(mix(f[l+d],f[r+d],x),mix(f[l+u],f[r+u],x),y),
             mix(mix(g[l+d],g[r+d],x),mix(g[l+u],g[r+u],x),y),z);
}
struct ball{float x,y,z,r,w;};
vector<ball> cloud, spans[360];
void add(float x,float y,float z,float r,float w=1){
 cloud.push_back({x,y,z,r,w});
}
void tower(float x,float h, float base, float s){
 for(int i=0;i<12;i++){
  float k=i/12.f,r=s*(1.0-.45*k)*(.6+random01()*.48);
  float a=x+(random01()-.4)*s*1.7+k*2.7,b=base+h*k,c=(random01()-.5)*7;
  add(a,b,c,r);
  for(int j=0;j<5;j++)add(a+(random01()-.5)*r*1.9,b+(random01()-.4)*r*1.35,c+(random01()-.5)*r*1.9,r*(.35+random01()*.4));
 }
}
float density(float x,float y,float z,bool fine){
 float n=noise(x*.59,y*.59,z*.59)*.78+noise(x*1.18,y*1.18,z*1.18)*.4+noise(x*2.37,y*2.37,z*2.37)*.19;
 if(fine)n+=noise(x*5,y*5,z*5)*.11+noise(x*10,y*10,z*10)*.057+noise(20*x,20*y,20*z)*.035;
 float dx=x+noise(x*.34,y*.34,z*.34)*1.07+n*.56;
 float dy=y+noise(x*.27+36,y*.32,z*.29)*1.05+n*.42;
 float dist=-36;
 for(auto b:spans[(int(floor(x))+540)%360]){
  float i=(dx-b.x)*b.w,j=dy-b.y,k=z-b.z;
  float q=b.r*b.r-i*i-j*j-k*k;
  dist=max(dist,q/(2*b.r));
 }
 return clamp((dist+n*.62f)*2.f,0.f,1.f);
}
unsigned char out[1080][6480][4];
int main(){
 srand(42);for(auto &n:ns)n=random01()*2-1;
 tower(-37,21,4,7);tower(-24,11.6,4,5);tower(-16,6,3,4);
 tower(36,14,4,7);tower(47,22,6,8);tower(25,6,3,3.7);
 for(int i=0;i<20;i++)tower(56+i*13.1,random01()*22+3,4,random01()*5+3);
 for(int i=0;i<285;i++)add(random01()*360-180,random01()*4+.2,random01()*6-2,random01()*2+.65,.43);
 for(int i=0;i<86;i++)add(random01()*360-180,random01()*23+4,random01()*5-5,random01()*1.16+.51,.52);
 add(-5,10,0,.9,.5);add(-2.8,10.25,0,1,.63);add(19,13.75,0,.88,.3);
 for(auto b:cloud) for(int i=0;i<360;i++)for(int j=-1;j<=1;j++){
  auto a=b;a.x+=360*j;
  if(abs(i-179.5-a.x)<a.r/a.w+2.5)spans[i].push_back(a);
 }
 #pragma omp parallel for schedule(dynamic)
 for(int i=0;i<6480;i++){
  float x=i/18.f-180;
  float top=0;
  for(auto b:spans[i/18])top=max(top,b.y+b.r+2);
  for(int j=0;j<1080&&j<top*18;j++){
   float y=j/18.f;float op=0,col=0;
   for(float z=-12;z<12&&op<.998;z+=.155){
    float a=density(x,y,z,true);
    if(a<=0)continue;
    float sun=0;
    for(float s=.2;s<10;s*=1.72)sun+=density(x-s*.72,y+s*.77,z-s*.28,false)*s*.45;
    float li=.22+.75*exp(-sun*.88)+.15*exp(-sun*.16)-max(0.f,(5-y)*.026f);
    float f=(1-op)*a*.3;
    col+=f*li;op+=f;
   }
   if(op>.001){
    auto p=out[1079-j][i];
    p[0]=p[1]=p[2]=clamp(col/op,0.f,1.f)*255;
    p[3]=op*255;
   }
  }
 }
 fwrite(out,1,sizeof(out),stdout);
}

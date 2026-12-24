"""Experimental v0.5; requires adjacent v03 and v04. No new physiology."""
import inspect,csv,itertools,sys
from dataclasses import dataclass
import metropunk_v03 as old
import metropunk_v04 as v4
@dataclass(frozen=True)
class Config(old.Config):
    water_l:float=140
    food_kcal:int=110000
    method:str='forecast'
# Reuse v04 exact M01 implementation, replace only scenario and allocation.
src=v4.src
src=src.replace('stock=[10000*c.supply]*2; remote=[60000*c.supply]*2','stock=[10000.,10000.]; remote=[c.water_l*1000-10000,c.food_kcal-10000]')
src=src.replace('10000*c.supply','10000')
src=src.replace('p=c.policy','p=c.policy')
a=src.index('        if p=="adaptive" or is_paced:'); b=src.index('        if p=="late":',a)
src=src[:a]+'''        if c.method in ('forecast','combined','risk'):
            left=(T-t)/60
            # Forecast from delivered inventory only; 3 rest slots, normal otherwise.
            rest=min(3,alive)/max(1,alive)
            needw=sum(max(0,(4-rest)*left+25-W[i])/.04 for i in range(N) if H[i]>0)
            needf=sum(max(0,(2.5-.5*rest)*left+15-F[i])/.03 for i in range(N) if H[i]>0)
            wt= max(8,min(65,25+30*(stock[0]/max(1,needw)-1)))
            ft= max(5,min(55,15+30*(stock[1]/max(1,needf)-1)))
        elif c.method=='equal': wt,ft=35,25
        elif c.method=='need': wt,ft=60,50
        elif c.method=='worker': wt,ft=35,25
'''+src[b:]
src=src.replace('if c.priority=="risk":','if c.method in ("risk","combined") or c.priority=="risk":')
src=src.replace('        if c.window_priority and any','        if c.method=="equal":\n            order.sort(key=lambda i:((i-t)%N))\n        if c.window_priority and any')
a=src.index('            if is_paced:\n                frac=');b=src.index('            if W[i]<wt',a)
src=src[:a]+'''            if c.method=='equal':
                # Equal cumulative per-person quota; actual received stock only.
                frac=min(1,(t+720)/T)
                allow=[min(stock[j],max(0,received[j]*frac/max(1,alive)-personal[i][j])) for j in range(2)]
            if c.method=='worker' and can_haul: wt,ft=60,45
            elif c.method=='worker': wt,ft=35,25
'''+src[b:]
src=src.replace('    snapshots={}​','    snapshots={}') if False else src
src=src.replace('    snapshots={}','    snapshots={}; personal=[[0.,0.] for _ in range(N)]')
src=src.replace('used[j]+=q','used[j]+=q; personal[i][j]+=q')
# Allow rest for healthy people as an explicit policy, not physiology change.
src=src.replace('and H[i]<90 and nr<3','and nr<3')
# No overclaim: combined delivery retains v03 reservation semantics.
ns=vars(old).copy();exec(src,ns);simulate=ns['simulate']
if __name__=='__main__':
 rows=[]
 for w,f,m in itertools.product((70,110,140,170,200),(70000,110000,150000),('idle','equal','need','forecast','risk','worker','combined')):
  c=Config('idle' if m=='idle' else 'fixed',cap=8,water_deadline=360,food_deadline=1080,water_l=w,food_kcal=f,method=m,window_priority=m in ('worker','combined'),priority='need')
  for t,r in simulate(c).items(): rows.append(dict(water_initial_l=w,food_initial_kcal=f,method=m,**r))
 with open(sys.argv[1] if len(sys.argv)>1 else 'metropunk_v05_results.csv','w') as f:
  writer=csv.DictWriter(f,fieldnames=rows[0]);writer.writeheader();writer.writerows(rows)
 print('runs',len(rows)//2)
 for w in (70,110,140,170,200):
  for f in (70000,110000,150000):
   rr=[r for r in rows if r['minute']==10080 and r['water_initial_l']==w and r['food_initial_kcal']==f]
   print(w,f,[(r['method'],r['alive'],r['adequate']) for r in rr])

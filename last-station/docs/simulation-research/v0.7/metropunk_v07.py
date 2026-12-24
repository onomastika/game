"""Factorial ablation of v06. No physiology changes. Run beside v03–v06."""
import itertools,csv
from dataclasses import dataclass
import metropunk_v06 as v6
@dataclass(frozen=True)
class Config(v6.v5.Config):
    quota:bool=False
    high:bool=False
    adaptive:bool=False
s=v6.s.replace("if c.method=='equal':\n                # Equal", "if c.quota:\n                # Equal")
s=s.replace('        if p=="late":','        wt,ft=(60,50) if c.high else (35,25)\n        if p=="late":')
# Fixed cap 8 vs adaptive deadline-based cap, existing heuristic; same arbitration.
s=s.replace('        if c.priority=="risk":','        if c.adaptive:\n            demands=[math.ceil(math.ceil(remote[j]/2000)*24/max(1,deadlines[j]-t)) for j in range(2) if remote[j]>0 and deadlines[j]>t]\n            cap=min(8,max([0]+demands)+(1 if demands else 0))\n        if c.priority=="risk":')
# Hold arbitration constant (need order) across factorial cells.
ns=vars(v6.v5.old).copy();exec(s,ns);simulate=ns['simulate']
def main():
 rows=[]; deaths=[]
 for w,f,q,h,a in itertools.product((140,150),(110000,150000),(False,True),(False,True),(False,True)):
  c=Config('fixed',cap=8,water_deadline=360,food_deadline=1080,water_l=w,food_kcal=f,method='need',priority='need',quota=q,high=h,adaptive=a)
  r=simulate(c); key=dict(water_initial_l=w,food_initial_kcal=f,quota=q,high=h,adaptive=a)
  rows.extend(dict(**key,**r[t]) for t in (1440,10080)); deaths.extend(dict(**key,**d) for d in r['deaths'])
 for name,data in [('results',rows),('deaths',deaths)]:
  with open('metropunk_v07_'+name+'.csv','w') as out:
   fields=list(data[0]) if data else ["water_initial_l","food_initial_kcal","quota","high","adaptive","person","minute","W","F","water_l","food_kcal","damage_W","damage_F","damage_work","task"]; wr=csv.DictWriter(out,fieldnames=fields);wr.writeheader();wr.writerows(data)
 print(len(rows)//2,len(deaths))
if __name__=='__main__':main()

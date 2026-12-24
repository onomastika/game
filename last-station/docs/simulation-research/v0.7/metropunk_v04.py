import csv,itertools,inspect
import metropunk_v03 as old
from dataclasses import replace
src=inspect.getsource(old.simulate)
src=src.replace('def simulate(c,','def simulate(c,').replace('detail=False):','detail=False, physiology="M01"):')
src=src.replace('q/20','q*(.04 if physiology=="M01" else .05)').replace('q/40','q*(.03 if physiology=="M01" else .025)')
a=src.index('            W[i]-=.045'); b=src.index('            H[i]=clip(H[i])',a)
orig=src[a:b]
new='''            if physiology=="M01":
                W[i]=clip(W[i]-(6 if active else 3 if resting else 4)/60)
                F[i]=clip(F[i]-(3.75 if active else 2 if resting else 2.5)/60)
                critical_w+=W[i]<25; critical_f+=F[i]<15; zero_w+=W[i]==0; zero_f+=F[i]==0
                H[i]-=c.damage_scale*(2.5*max(0,1-W[i]/25)+.25*max(0,1-F[i]/20))/60
                if active: H[i]-=.035
                if resting and H[i]>=30 and W[i]>=50 and F[i]>=50: H[i]+=.25/60*c.recovery_scale
            else:
'''+''.join('    '+line+'\n' for line in orig.splitlines())
src=src[:a]+new+src[b:]
src=src.replace('*.045*left','*.045*left') # preserve old policy forecast in matched comparison
ns=vars(old).copy();exec(src,ns);simulate=ns['simulate']
if __name__=='__main__':
 rows=[]
 for phys,s,p in itertools.product(('legacy','M01'),(.3,.6,1),('idle','care','extract','balance','paced','paced_critical','paced_health','paced_zero')):
  c=old.Config(p,s,cap=5 if p.startswith('paced') else 3,water_threshold=35,food_threshold=10,buffer=180,priority='risk' if p.startswith('paced') else 'need',window_priority=p.startswith('paced'))
  for t,r in simulate(c,physiology=phys).items(): rows.append(dict(physiology=phys,supply=s,policy=p,**r))
 with open('/mnt/data/metropunk_v04_results.csv','w') as f:
  w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
 for r in rows:
  if r['minute']==10080: print(r['physiology'],r['supply'],r['policy'],r['alive'],r['adequate'],r['H_all'],r['water_l'],r['zero_W_person_h'])

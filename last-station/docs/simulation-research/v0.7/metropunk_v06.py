import itertools,csv,collections
import metropunk_v05 as v5
# Instrument existing source without changing decisions or physiology.
s=v5.src.replace('    snapshots={};','    deathlog=[]; damage=[[0.,0.,0.] for _ in range(N)]; snapshots={};')
s=s.replace('                H[i]-=c.damage_scale*(2.5*max(0,1-W[i]/25)+.25*max(0,1-F[i]/20))/60','                dw=c.damage_scale*2.5*max(0,1-W[i]/25)/60; df=c.damage_scale*.25*max(0,1-F[i]/20)/60\n                damage[i][0]+=dw; damage[i][1]+=df\n                H[i]-=c.damage_scale*(2.5*max(0,1-W[i]/25)+.25*max(0,1-F[i]/20))/60')
s=s.replace('                if active: H[i]-=.035','                if active: H[i]-=.035; damage[i][2]+=.035')
s=s.replace('if H[i]==0: deaths.append(t+1); death_min[i]=t+1','if H[i]==0:\n                deaths.append(t+1); death_min[i]=t+1\n                deathlog.append(dict(person=i+1,minute=t+1,W=W[i],F=F[i],water_l=stock[0]/1000,food_kcal=stock[1],damage_W=damage[i][0],damage_F=damage[i][1],damage_work=damage[i][2],task=kind[i]))')
s=s.replace('    return snapshots','    snapshots["deaths"]=deathlog\n    return snapshots')
ns=vars(v5.old).copy();exec(s,ns);simulate=ns['simulate']
def main():
 rows=[]; deaths=[]
 configs=set(itertools.product((140,150,160,170),(110000,120000,130000,140000,150000),('need','equal'),(360,),(1080,)))
 configs.update(itertools.product((140,170),(110000,150000),('need','equal'),(180,360,480),(720,1080)))
 for w,f,m,wd,fd in sorted(configs):
  c=v5.Config('fixed',cap=8,water_deadline=wd,food_deadline=fd,water_l=w,food_kcal=f,method=m,priority='need')
  r=simulate(c); key=dict(water_initial_l=w,food_initial_kcal=f,method=m,water_deadline=wd,food_deadline=fd)
  rows.extend(dict(**key,**r[t]) for t in (1440,10080)); deaths.extend(dict(**key,**d) for d in r['deaths'])
 for name,data in [('results',rows),('deaths',deaths)]:
  with open('/mnt/data/metropunk_v06_'+name+'.csv','w') as out:
   wr=csv.DictWriter(out,fieldnames=data[0]);wr.writeheader();wr.writerows(data)
 print(len(configs),len(deaths))
if __name__=='__main__':main()

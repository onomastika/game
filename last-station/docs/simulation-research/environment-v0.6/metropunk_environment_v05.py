"""Synthetic Environment Core v0.4 numerical experiment; not a physical model.
Run: python metropunk_environment_v05.py (Python 3.10+, numpy).
All coefficients are hypotheses, not approved rules.
"""
from dataclasses import dataclass, replace
from itertools import permutations
from math import exp
import json, random
from pathlib import Path
import numpy as np

V=np.array([8.,2.,3.,3.,1.,1.])
EDGES=[(0,1,.8),(0,4,.8),(0,5,.8),(4,2,1.),(5,3,1.)]
CAP=np.array([10,4,6,6,4,4])
TASKS=("vent","water","aid")
LIMITS=np.array([3,2,2])
WORK=np.array([12.,5.,7.])
DEADLINE=np.array([24.,3.,4.])
TASK_ZONE=np.array([2,3,1])
STRATEGIES={"idle":None,"shelter":(), "vent_only":(0,), "water_only":(1,), "aid_only":(2,), "adaptive":(1,2,0)}
STRATEGIES.update({"_".join(TASKS[i] for i in p):p for p in permutations(range(3))})

@dataclass(frozen=True)
class Params:
    exchange:float=1
    source:float=1
    smoke_damage:float=1
    hazard:float=1
    heat:float=0
    water:float=36
    workers:int=6
    health:float=55
    travel:float=.25
    vent_rate:float=1.2
    aid_damage:float=15
    thermal_damage:float=1

def smoke_rates(p, repaired, hour, source_active=True):
    source=np.zeros(6)
    if source_active and hour < 8-1e-9: source[2]=.45*p.source
    removal=np.full(6,.04)
    if repaired: removal[2]+=p.vent_rate
    return source,removal

def smoke_step(s, dt, p, repaired, hour, source_active=True, edges=EDGES, removal_override=None):
    q,r=smoke_rates(p,repaired,hour,source_active)
    if removal_override is not None: r=np.full(6,removal_override)
    # Substep automatically so update is convex even for strong exchange.
    conductance=np.zeros(6)
    for i,j,g in edges:
        conductance[i]+=g*p.exchange/V[i]; conductance[j]+=g*p.exchange/V[j]
    n=max(1,int(np.ceil(dt*np.max(conductance+q+r))))
    h=dt/n
    for _ in range(n):
        ds=q*(100-s)-r*s
        for i,j,g in edges:
            flux=g*p.exchange*(s[j]-s[i])
            ds[i]+=flux/V[i]; ds[j]-=flux/V[j]
        s=s+h*ds
    return s

def profile(p, repaired, dt=.25, total=24, isolate=False):
    s=np.array([0.,0,60,0,20,0])
    output={0:s.tolist()}
    for tick in range(round(total/dt)):
        t=tick*dt
        s=smoke_step(s,dt,p,repaired is not None and t>=repaired-1e-9,t,edges=[e for e in EDGES if not (isolate and t>=2-1e-9 and e[:2]==(4,2))])
        if abs((t+dt)%1)<1e-8 or abs((t+dt)%1-1)<1e-8:
            output[round(t+dt)]=s.tolist()
    return output

def simulate(p=Params(), strategy="vent_water_aid", dt=.25, trace=False, rotate=False):
    assert abs(round(1/dt)*dt-1)<1e-8
    n=20; eligible=np.arange(min(p.workers,n))
    h=np.full(n,100.); h[16:]=p.health
    hydration=np.full(n,90.)
     # Food sufficient; satiety unchanged in test.
    pos=np.array([0]*10+[1]*4+[2]*3+[3]*3)
    dest=pos.copy(); transit=np.zeros(n); assigned=np.full(n,-1)
    base_s=np.array([0.,0,60,0,20,0]); s=base_s.copy()
    temp=np.array([22.,20,18,18,12,12])
    target=np.array([20.,20,18,18,10,10])+p.heat
    hazard=np.array([0.,0,0,80,20,40])*p.hazard
    hazard=np.minimum(100,hazard)
    stock=p.water; progress=np.zeros(3); completed=np.full(3,np.inf)
    aid_event=False
    hours_work=0.; hours_booked=0.; hours_move=0.; lost_h_env=0.; lost_h_water=0.; lost_h_aid=0.
    trajectory=[]
    priority=STRATEGIES[strategy]
    for tick in range(round(24/dt)):
        t=tick*dt; end=t+dt
        # Deadline events at exact boundaries (complete by deadline is allowed).
        if t>=4-1e-9 and not aid_event:
            aid_event=True
            if completed[2]>4+1e-9:
                harm=np.minimum(h[16:],p.aid_damage)
                h[16:]-=harm; lost_h_aid+=sum(harm)
        repaired=completed[0]<=t+1e-9
        s_next=smoke_step(s,dt,p,repaired,t)
        temp_next=temp+(target-temp)*(1-exp(-.12*dt))
        avg_s=(s+s_next)/2; avg_t=(temp+temp_next)/2
        d=(.15*np.maximum(0,16-avg_t)+.2*np.maximum(0,avg_t-28))*p.thermal_damage+.06*avg_s*p.smoke_damage+.04*hazard
        extra=.15*np.maximum(0,avg_t-28)
        alive=h>1e-9
        if priority is not None and abs(t-round(t))<1e-8:
            # Plan only once/hour, no future knowledge. Preserve assignments where feasible.
            available=set(i for i in eligible if h[i]>=25)
            new=np.full(n,-1)
            if strategy=="adaptive":
                projected=.05*float(np.sum((3+extra[pos])*alive))*(24-t)
                priority=(1,2,0) if stock<projected-1e-9 else (2,0,1)
            for task in priority:
                if completed[task]<np.inf or t>=DEADLINE[task]-1e-9: continue
                need=min(int(LIMITS[task]),len(available))
                chosen=sorted(available,key=lambda i:(assigned[i]!=task,-h[i],i))[:need]
                for i in chosen: new[i]=task; available.remove(i)
            planned=dest.copy()
            for i in range(n):
                if new[i]>=0: planned[i]=TASK_ZONE[new[i]]
            # Organized rest slots only; task occupants don't reserve rest slots.
            resting=[i for i in range(n) if alive[i] and new[i]<0]
            order=sorted(range(6),key=lambda z:(d[z]+extra[z]*.2,z))
            # Stable priority for weak -> safe; or rotation prioritizes greatest cumulative loss.
            # Both replan only hourly; alternate rotation uses current health deficit,
            # with fragile people protected through lower health ranking.
            if rotate:
                resting.sort(key=lambda i:(h[i],i))
            else:
                resting.sort(key=lambda i:(i<16,i)) # initially vulnerable first; no free rotation
            slots=[z for z in order for _ in range(CAP[z])]
            assert len(slots)>=len(resting)
            for i,z in zip(resting,slots): planned[i]=z
            for i in range(n):
                if alive[i] and planned[i]!=dest[i]:
                    # Restrict retargeting while in transit; hourly decisions, travel <= hour.
                    assert transit[i]<1e-7
                    dest[i]=planned[i]; transit[i]=p.travel
                    if p.travel==0: pos[i]=dest[i]
            assigned=new
        # Integrate transit and destination dwell in exact fractions of tick.
        move=np.minimum(transit,dt); dwell=dt-move
        env_loss=(d[pos]+d[dest])*.5*move+d[dest]*dwell
        water_need=3*dt+((extra[pos]+extra[dest])*.5*move+extra[dest]*dwell)
        water_need=np.where(alive,water_need,0)
        need_units=.05*sum(water_need)
        frac=min(1,stock/need_units) if need_units>0 else 1.
        stock-=need_units*frac
        hydration=np.maximum(0,hydration-water_need*(1-frac))
        water_damage=.08*np.maximum(0,70-hydration)*dt
        new_h=np.maximum(0,h-env_loss-water_damage)
        lost_h_env+=float(np.sum(np.minimum(h,env_loss)*alive))
        lost_h_water+=float(np.sum(np.minimum(np.maximum(0,h-env_loss),water_damage)*alive))
        # Work only while alive, eligible, at destination, not moving.
        # Dead/too sick at start cannot work; no work if dies/becomes incapacitated by end.
        hours_booked+=float(np.sum(dt*(alive&(assigned>=0))))
        canwork=(h>=25)&(new_h>=25)&(assigned>=0)
        for task in range(3):
            if completed[task]<np.inf or t>=DEADLINE[task]-1e-9: continue
            work=float(np.sum(dwell[canwork&(assigned==task)]))
            actual=min(work,WORK[task]-progress[task]); progress[task]+=actual; hours_work+=actual
            if progress[task]>=WORK[task]-1e-8:
                completed[task]=end
                if task==1 and end<=3+1e-9: stock+=40
        hours_move+=float(np.sum(move*alive))
        h=new_h; transit-=move; pos=np.where(transit<=1e-8,dest,pos)
        s=s_next; temp=temp_next
        if trace and (tick+1)%round(1/dt)==0:
            trajectory.append(dict(hour=round(end,5),mean=float(np.mean(h)),minimum=float(min(h)),stock=float(stock),smoke=[float(x) for x in s]))
        assert stock>=-1e-7 and np.all(h>=0) and np.all(hydration>=0) and np.all(s>=-1e-7) and np.all(s<=100+1e-7)
    assert abs((20-4)*100+4*p.health-float(sum(h))-(lost_h_env+lost_h_water+lost_h_aid))<1e-6
    assert hours_work<=hours_booked+1e-6 and hours_booked<=p.workers*24+1e-6
    res=dict(survivors=int(sum(h>1e-9)),mean=float(np.mean(h)),minimum=float(min(h)),hydration=float(np.mean(np.where(h>1e-9,hydration,0))),water=float(stock),
        complete=[None if np.isinf(x) else float(x) for x in completed],
        work=hours_work,booked=hours_booked,move=hours_move,env=lost_h_env,water_damage=lost_h_water,aid_damage=lost_h_aid)
    if trace: res["trace"]=trajectory
    return res

def rank(r):
    return (r["survivors"],round(r["mean"],5),round(r["minimum"],5),round(r["water"],5))
def dominates(a,b):
    # Pareto: survival, mean/min Health, mean hydration, remaining water.
    keys=("survivors","mean","minimum","hydration","water")
    return all(a[k]>=b[k]-1e-6 for k in keys) and any(a[k]>b[k]+1e-6 for k in keys)

def tests():
    rng=np.random.default_rng(5); maxmass=0; maxorder=0
    for _ in range(100):
        s=rng.uniform(0,100,6)
        p=replace(Params(),exchange=float(rng.uniform(.1,8)))
        b=smoke_step(s,1,p,False,0,False,removal_override=0)
        c=smoke_step(s,1,p,False,0,False,edges=list(reversed(EDGES)),removal_override=0)
        maxmass=max(maxmass,abs(float(V@b-V@s)))
        maxorder=max(maxorder,float(np.max(np.abs(b-c))))
        assert min(b)>=-1e-9 and max(b)<=100+1e-9
    assert maxmass<1e-9 and maxorder<1e-9
    clean=smoke_step(np.zeros(6),1,Params(),False,9,False)
    assert np.all(clean==0)
    return dict(max_mass_error=maxmass,max_order_difference=maxorder,tests=100)

def main():
    p=Params()
    out={"checks":tests(),"params":p.__dict__,"baseline":{},"profiles":{},"convergence":{},"sensitivity":{}}
    candidates=list(STRATEGIES)+["rotate"]
    def run(p,name,dt=.25,trace=False):
        return simulate(p,"shelter" if name=="rotate" else name,dt,trace,rotate=name=="rotate")
    for name in candidates: out["baseline"][name]=run(p,name,trace=True)
    for repair in [None,4,8]:
        out["profiles"][str(repair)]=profile(p,repair)
    out["profiles"]["isolated_at_2"]=profile(p,None,isolate=True)
    for dt in [.5,.25,1/12,1/60]:
        # .5 travel integrates half-step exactly but completion rounded to step.
        out["convergence"][str(dt)]={name:run(p,name,dt) for name in ["idle","shelter","vent_water_aid","water_aid_vent"]}
    ranges={"exchange":[.3,1,3],"source":[.5,1,2],"smoke_damage":[.5,1,2],"hazard":[.5,1,1.5],"heat":[-8,0,18],"water":[18,36,70,90],"workers":[4,6,8],"health":[35,55,75],"travel":[0,.25,.5],"vent_rate":[.4,1.2,2],"thermal_damage":[.5,1,2]}
    for field,values in ranges.items():
        out["sensitivity"][field]={}
        for value in values:
            results={name:run(replace(p,**{field:value}),name) for name in candidates}
            out["sensitivity"][field][str(value)]={n: {k:v for k,v in r.items() if k!="trace"} for n,r in results.items()}
    rng=random.Random(20261224)
    scenarios=[]
    for i in range(192):
        q=replace(p,**{field:rng.choice(values) for field,values in ranges.items()})
        result={name:run(q,name) for name in candidates}
        scenarios.append(dict(params=q.__dict__,result=result))
    out["scenarios"]=scenarios
    out["aggregate"]={}
    for name in candidates:
        rows=[x["result"][name] for x in scenarios]
        wins=0.; frontier=0; dead=0; survivor_regret=0; mean_regret=0
        for x,r in zip(scenarios,rows):
            allr=x["result"]; best=max(rank(y) for y in allr.values())
            tied=[a for a,b in allr.items() if rank(b)==best]
            if name in tied: wins+=1/len(tied)
            frontier+=not any(dominates(x,r) for x in allr.values())
            dead+=r["survivors"]<20
            survivor_regret+=best[0]-r["survivors"]
            mean_regret+=best[1]-r["mean"] # lex best may not maximize mean
        out["aggregate"][name]=dict(wins=wins,frontier=frontier,death_cases=dead,mean_survivors=float(np.mean([r["survivors"] for r in rows])),mean_health=float(np.mean([r["mean"] for r in rows])),mean_min=float(np.mean([r["minimum"] for r in rows])),survivor_regret=survivor_regret/len(rows),mean_regret=mean_regret/len(rows))
    out["pairwise_dominance"]={a:{b:sum(dominates(x["result"][a],x["result"][b]) for x in scenarios) for b in candidates if a!=b} for a in candidates}
    output=Path(__file__).with_name("metropunk_environment_v05_results.json")
    output.write_text(json.dumps(out,ensure_ascii=False,indent=2))
    print("CHECKS",out["checks"])
    print("BASELINE")
    for k,r in out["baseline"].items(): print(k, {x:round(r[x],2) for x in ["survivors","mean","minimum","hydration","water","work","move"]},r["complete"])
    print("AGGREGATE")
    for k,r in sorted(out["aggregate"].items(),key=lambda item:-item[1]["wins"]): print(k,{x:round(v,3) for x,v in r.items()})
    print("OUTPUT",output)
def extra_tests():
    output=Path(__file__).with_name("metropunk_environment_v05_results.json")
    out=json.loads(output.read_text())
    candidates=list(STRATEGIES)+["rotate"]
    cases={
        "original_workloads":([12,6,8],[24,3,4]),
        "tight_vent":([24,5,7],[24,3,4]),
        "quick_vent":([6,5,7],[24,3,4]),
        "light_work":([8,4,5],[24,3,4]),
    }
    out["schedule_sensitivity"]={}
    original_work=WORK.copy(); original_deadline=DEADLINE.copy()
    # Perturb workload alone; deadlines remain unchanged.
    for name,(work,deadline) in cases.items():
        if deadline!=[24,3,4]: continue
        WORK[:]=work
        try:
            out["schedule_sensitivity"][name]={n:simulate(strategy="shelter" if n=="rotate" else n,rotate=n=="rotate") for n in candidates}
        finally:
            WORK[:]=original_work; DEADLINE[:]=original_deadline
    # Recheck a counterexample plus the abundant-water setting with minute steps.
    stress=replace(Params(),exchange=3,source=1,smoke_damage=2,hazard=1.5,heat=18,water=18,workers=4,health=75,travel=.5,vent_rate=.4,thermal_damage=2)
    out["minute_counterexamples"]={}
    for name,p in [("abundant_water",replace(Params(),water=90)),("combined_stress",stress)]:
        out["minute_counterexamples"][name]={n:simulate(p,n,1/60) for n in ["water_aid_vent","water_vent_aid","vent_aid_water","aid_vent_water","adaptive"]}
    out["ablation"]={}
    # Remove direct impacts one at a time; keep environmental dynamics and actions.
    for label,p in [("base",Params()),("no_smoke_damage",replace(Params(),smoke_damage=0)),
                    ("no_hazard",replace(Params(),hazard=0)),("no_thermal_health_damage",replace(Params(),thermal_damage=0))]:
        out["ablation"][label]={n:simulate(p,n) for n in ["idle","shelter","vent_only","water_aid_vent","adaptive"]}
    output.write_text(json.dumps(out,ensure_ascii=False,indent=2))
    print("EXTRA")
    for case,r in out["schedule_sensitivity"].items():
        best=max(rank(x) for x in r.values()); winners=[name for name,x in r.items() if rank(x)==best]
        print(case,winners,best,r[winners[0]]["complete"])
    for case,r in out["minute_counterexamples"].items():
        print(case,[(name,rr["survivors"],round(rr["mean"],2),rr["complete"]) for name,rr in r.items()])
if __name__=="__main__":
    import sys
    if "--extra" not in sys.argv: main()
    extra_tests()

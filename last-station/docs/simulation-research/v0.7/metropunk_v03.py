"""MetroPunk Simulation Core v0.3 -- experimental, not approved.
Reimplements the exact v0.2 fixture with additional policies and diagnostics.
Run: python metropunk_v03.py [output.csv]; no third-party dependencies.
H/F/W only; task bookkeeping and diagnostic counters are not physiology.
Time: minutes; water ml, food kcal; all coefficients are synthetic game values.
"""
import csv, math, sys, itertools, json
from dataclasses import dataclass, asdict
from collections import Counter

N=10
DAY=1440
T=DAY*7
@dataclass(frozen=True)
class Config:
    policy:str
    supply:float=1
    cap:int=3
    water_deadline:int=180
    food_deadline:int=720
    min_worker_h:float=70
    water_threshold:float=25
    food_threshold:float=15
    buffer:int=720
    damage_scale:float=1
    recovery_scale:float=1
    priority:str="need"
    window_priority:bool=False
    deadline:str="return" # v0.2 convention: full round trip by closure
    tag:str=""

def clip(v): return min(100,max(0,v))

def simulate(c, horizon=T, capture=DAY, checks=True, detail=False):
    H=[45.,60.,75.]+[90.]*7; F=[70.]*N; W=[65.]*N
    stock=[10000*c.supply]*2; remote=[60000*c.supply]*2
    initial=[stock[k]+remote[k] for k in range(2)]
    received=stock[:]; used=[0.,0.]; lost=[0.,0.]; expired=[0.,0.]
    kind=[-1]*N; end=[0]*N; cargo=[0.]*N; item=[-1]*N
    work=0; trips=0; deaths=[]; critical_w=critical_f=zero_w=zero_f=0
    productive_by_type=[0,0]; death_min=[None]*N; work_by_person=[0]*N
    reservations=[0.,0.]; peak_workers=0
    deadlines=[c.water_deadline,c.food_deadline]
    snapshots={}
    def snapshot(t):
        alive=[i for i in range(N) if H[i]>0]
        adequate=[i for i in alive if H[i]>=30 and W[i]>=25 and F[i]>=15]
        mean=lambda a: round(sum(a[i] for i in alive)/len(alive),4) if alive else None
        return dict(minute=t,alive=len(alive),adequate=len(adequate),H_all=round(sum(H)/N,4),
             H_live=mean(H),H_min=round(min(H[i] for i in alive),4) if alive else None,W_live=mean(W),F_live=mean(F),
             W_min=round(min(W[i] for i in alive),4) if alive else None,F_min=round(min(F[i] for i in alive),4) if alive else None,
             water_l=stock[0]/1000,food_kcal=stock[1],expired_water_l=expired[0]/1000,expired_food=expired[1],
             delivered_water_l=(received[0]-10000*c.supply)/1000,delivered_food=received[1]-10000*c.supply,
             water_used_l=used[0]/1000,food_used=used[1],lost_water_l=lost[0]/1000,lost_food=lost[1],
             work_min=work,trips=trips,peak_workers=peak_workers,critical_W_person_h=round(critical_w/60,4),
             critical_F_person_h=round(critical_f/60,4),zero_W_person_h=round(zero_w/60,4),zero_F_person_h=round(zero_f/60,4),
             first_death=min(deaths) if deaths else None, pending=sum(k>=0 for k in kind),
             reserved_water_l=reservations[0]/1000,reserved_food=reservations[1],
             cargo_water_l=sum(cargo[i] for i in range(N) if item[i]==0 and kind[i]==2)/1000,
             cargo_food=sum(cargo[i] for i in range(N) if item[i]==1 and kind[i]==2))
    for t in range(horizon):
        # v0.2 boundary: close unreserved cache, then complete tasks.
        for k in range(2):
            if t==deadlines[k]: expired[k]+=remote[k]; remote[k]=0
        for i in range(N):
            k=kind[i]
            if k<0 or (H[i]>0 and t<end[i]): continue
            j=item[i]; q=cargo[i]
            if k==2:
                if H[i]<=0: lost[j]+=q
                else: stock[j]+=q; received[j]+=q; trips+=1
            elif k in (0,1):
                reservations[j]-=q
                if H[i]<=0: lost[j]+=q  # v0.2 convention; return unused ration is separate future rule
                else:
                    if k==0: W[i]=min(100,W[i]+q/20)
                    else: F[i]=min(100,F[i]+q/40)
                    used[j]+=q
            kind[i]=-1; item[i]=-1; cargo[i]=0
        alive=sum(h>0 for h in H)
        # Preserve baseline thresholds and arbitration exactly.
        p=c.policy
        is_paced=p in ("paced","paced_critical","paced_health","paced_zero")
        wt,ft=(35,25) if p=="extract" else (65,55)
        cap=10 if p=="extract" else c.cap
        wh=0 if p=="extract" else c.min_worker_h
        if p in ("fixed","adaptive","late") or is_paced:
            wt,ft=c.water_threshold,c.food_threshold
        if p=="adaptive" or is_paced:
            # Forecast based on physically received stock only; no guarantee of future caches.
            # Threshold never rises unnecessarily above baseline, not a new human state.
            left=max(1,T-t)
            wr=(stock[0]+reservations[0])*50/1000/max(1,alive)/(.045*left)
            fr=(stock[1]+reservations[1])*25/1000/max(1,alive)/(.025*left)
            wt=min(65,c.water_threshold+40*max(0,min(1,wr-1)))
            ft=min(55,c.food_threshold+40*max(0,min(1,fr-1)))
        if p=="late":
            wt,ft=(0,0) if t<T-180 else (65,55)
        nw=kind.count(2); nr=kind.count(3)
        # Deadline-based demand for labour (heuristic, no optimality claim).
        if (p=="adaptive" or is_paced) and c.cap==0:
            demands=[math.ceil(math.ceil(remote[j]/2000)*24/max(1,deadlines[j]-t)) for j in range(2) if remote[j]>0 and deadlines[j]>t]
            cap=min(10,max([0]+demands)+ (1 if demands else 0))
        if c.priority=="risk":
            # Need-based, with low H weighted in scarcity. Deterministic ties.
            order=sorted(range(N),key=lambda i:(min(W[i]/25,F[i]/15)-max(0,70-H[i])/70,(i-t)%N))
        else:
            order=sorted(range(N),key=lambda i:(min(W[i],F[i]),(i-t)%N))
        if c.window_priority and any(remote[j]>0 and t<deadlines[j] for j in range(2)):
            # Healthy available workers first while a cache is still open.
            order.sort(key=lambda i:(H[i]<wh,-H[i] if H[i]>=wh else 0))
        for i in order if p!="idle" else ():
            if H[i]<=0 or kind[i]>=0: continue
            e=max(.01,min(1,H[i]/70,(F[i]+30)/60,(W[i]+20)/60))
            duration=math.ceil(24/e)
            options=[j for j in range(2) if remote[j]>0 and t+duration <= deadlines[j]]
            can_haul=(p in ("extract","balance","fixed","adaptive","late") or is_paced) and H[i]>=wh and nw<cap and bool(options)
            def haul():
                nonlocal nw
                j=min(options,key=lambda j:(deadlines[j],j)) if p in ("adaptive","fixed","late") or is_paced else options[0]
                q=min(2000,remote[j]); remote[j]-=q; cargo[i]=q; item[i]=j; kind[i]=2; end[i]=t+duration; nw+=1
            if c.window_priority and can_haul and W[i]>=25 and F[i]>=15 and H[i]>=30:
                haul(); continue
            k=-1; q=0
            # Budget cap redistributes finite stock across the entire 7d horizon.
            # Cumulative spending envelope includes reserved portions.
            allow=[stock[j] for j in range(2)]
            if is_paced:
                frac=min(1,(t+c.buffer)/(T+c.buffer))
                allow=[min(stock[j],max(0,received[j]*frac-used[j]-reservations[j]-lost[j])) for j in range(2)]
            if p=="paced_critical":
                if W[i]<10:allow[0]=stock[0]
                if F[i]<5:allow[1]=stock[1]
            elif p=="paced_health" and H[i]<50:
                if W[i]<10:allow[0]=stock[0]
                if F[i]<5:allow[1]=stock[1]
            elif p=="paced_zero":
                if W[i]<1:allow[0]=stock[0]
                if F[i]<1:allow[1]=stock[1]
            if W[i]<wt and allow[0]>=250: k=0; q=250
            elif F[i]<ft and allow[1]>=400: k=1; q=400
            if k>=0:
                stock[k]-=q; reservations[k]+=q; cargo[i]=q; item[i]=k; kind[i]=k; end[i]=t+(2 if k==0 else 8); continue
            if can_haul: haul(); continue
            if (p in ("care","balance","fixed","adaptive","late") or is_paced) and H[i]<90 and nr<3:
                kind[i]=3; end[i]=t+30; nr+=1
        peak_workers=max(peak_workers,nw)
        for i in range(N):
            if H[i]<=0: continue
            active=kind[i]==2; resting=kind[i]==3
            if active: work+=1; work_by_person[i]+=1; productive_by_type[item[i]]+=1
            # Arithmetic order mirrors v0.2 numpy model.
            W[i]-=.045
            F[i]-=.025
            if active: W[i]-=.025; F[i]-=.015
            W[i]=clip(W[i]); F[i]=clip(F[i])
            critical_w+=W[i]<25; critical_f+=F[i]<15; zero_w+=W[i]==0; zero_f+=F[i]==0
            H[i]-=c.damage_scale*(max(0,25-W[i])*.0015+max(0,15-F[i])*.0008)
            if active: H[i]-=.035
            if resting and W[i]>=40 and F[i]>=30: H[i]+=.012*c.recovery_scale
            H[i]=clip(H[i])
            if H[i]==0: deaths.append(t+1); death_min[i]=t+1
        if checks:
            assert all(0<=x<=100 for a in (H,F,W) for x in a)
            assert min(stock+remote)>=-1e-8
            assert 0<=nr<=3 and nw<=10
            for j in range(2):
                assert abs(initial[j]-(stock[j]+remote[j]+used[j]+lost[j]+expired[j]+sum(cargo[i] for i in range(N) if item[i]==j)))<1e-6
                assert abs(reservations[j]-sum(cargo[i] for i in range(N) if kind[i]==j))<1e-6
            assert all((kind[i]==-1 and cargo[i]==0 and item[i]==-1) or kind[i]==3 or cargo[i]>0 for i in range(N))
        if t+1==capture or t+1==horizon:
            snapshots[t+1]=snapshot(t+1)
    if detail:
        snapshots["individual"]=[dict(id=i+1,H=H[i],F=F[i],W=W[i],death_min=death_min[i],work_min=work_by_person[i]) for i in range(N)]
    return snapshots

def dominance(a,b):
    # Non-scalarized, diagnostic outcomes. H includes deaths; adequate is experimental.
    keys=("alive","adequate","H_all")
    return all(a[k]>=b[k]-1e-9 for k in keys) and any(a[k]>b[k]+1e-9 for k in keys)

def configs():
    for s in (.3,.6,1):
        for p in ("idle","care","extract","balance"):
            yield Config(p,s,tag="baseline")
        for p in ("fixed","adaptive","paced"):
            for cap in (3,5,7,10,0) if p!="fixed" else (3,5,7):
                yield Config(p,s,cap=cap,priority="risk",window_priority=True,tag="policy")
        # equal-policy control without the deadline-first ordering
        yield Config("paced",s,cap=5,priority="risk",window_priority=False,tag="policy")
    # grid over labour caps, deadlines; food deadline fixed; direct 7-day objective.
    for d,cap in itertools.product((90,120,180,240,360),(2,3,4,5,6,7,8,10,0)):
        yield Config("paced",1,cap=cap,water_deadline=d,priority="risk",window_priority=True,tag="window_grid")
    for d in (360,540,720,1080):
        yield Config("paced",1,cap=5,food_deadline=d,priority="risk",window_priority=True,tag="food_window")
    for wt,ft,buf in itertools.product((10,20,25,35),(10,15,25),(360,720)):
        yield Config("paced",1,cap=5,water_threshold=wt,food_threshold=ft,buffer=buf,priority="risk",window_priority=True,tag="ration_grid")
    for p in ("extract","balance","paced","late"):
        for damage in (.5,1,1.5,2):
            yield Config(p,1,cap=5 if p in ("paced","late") else 3, damage_scale=damage,
                priority="risk" if p in ("paced","late") else "need",window_priority=p=="paced",tag="physiology")
    for rec in (0,0.5,1,2):
        yield Config("paced",1,cap=5,recovery_scale=rec,priority="risk",window_priority=True,tag="rest")
    for wh in (30,45,60,70,80,90):
        yield Config("paced",1,cap=5,min_worker_h=wh,priority="risk",window_priority=True,tag="worker_health")
    for priority in ("need","risk"):
        yield Config("paced",1,cap=5,priority=priority,window_priority=True,tag="priority")
    for p in ("idle","late","paced"):
        yield Config(p,1,cap=5,priority="risk",window_priority=p=="paced",tag="exploit")

def refinements():
    for cap,buf,priority in itertools.product((4,5,6,7,8),(0,180,360),("need","risk")):
        yield Config("paced",1,cap=cap,water_threshold=35,food_threshold=10,buffer=buf,priority=priority,window_priority=True,tag="refine")
    for wt,ft in itertools.product((5,10,15,20,25,30),(5,15,25)):
        yield Config("fixed",1,cap=5,water_threshold=wt,food_threshold=ft,priority="need",window_priority=True,tag="fixed_grid")

# Exact rounded values independently reproduced by running the original v0.2.
BASELINE = {(1440, 0.3, 'idle'): [10, 70.7, 0.2, 34.0, 3.0, 0, 0, 18.0],
 (1440, 0.3, 'care'): [10, 82.0, 15.2, 41.0, 0.0, 0, 0, 18.0],
 (1440, 0.3, 'extract'): [10, 79.4, 36.6, 33.3, 13.5, 450, 18, 0.0],
 (1440, 0.3, 'balance'): [10, 84.5, 74.1, 63.4, 6.0, 432, 18, 0.0],
 (1440, 0.6, 'idle'): [10, 70.7, 0.2, 34.0, 6.0, 0, 0, 36.0],
 (1440, 0.6, 'care'): [10, 85.0, 30.2, 49.0, 0.0, 0, 0, 36.0],
 (1440, 0.6, 'extract'): [10, 77.8, 35.4, 32.6, 34.5, 907, 36, 0.0],
 (1440, 0.6, 'balance'): [10, 83.1, 73.0, 62.7, 27.0, 864, 36, 0.0],
 (1440, 1.0, 'idle'): [10, 70.7, 0.2, 34.0, 10.0, 0, 0, 60.0],
 (1440, 1.0, 'care'): [10, 85.9, 50.2, 59.0, 0.0, 0, 0, 60.0],
 (1440, 1.0, 'extract'): [10, 75.6, 46.4, 31.7, 60.0, 1530, 60, 0.0],
 (1440, 1.0, 'balance'): [10, 81.9, 72.1, 62.2, 37.0, 1224, 51, 18.0],
 (10080, 0.3, 'idle'): [0, 0.0, None, None, 3.0, 0, 0, 18.0],
 (10080, 0.3, 'care'): [0, 0.0, None, None, 0.0, 0, 0, 18.0],
 (10080, 0.3, 'extract'): [0, 0.0, None, None, 0.0, 450, 18, 0.0],
 (10080, 0.3, 'balance'): [0, 0.0, None, None, 0.0, 432, 18, 0.0],
 (10080, 0.6, 'idle'): [0, 0.0, None, None, 6.0, 0, 0, 36.0],
 (10080, 0.6, 'care'): [0, 0.0, None, None, 0.0, 0, 0, 36.0],
 (10080, 0.6, 'extract'): [0, 0.0, None, None, 0.0, 907, 36, 0.0],
 (10080, 0.6, 'balance'): [0, 0.0, None, None, 0.0, 864, 36, 0.0],
 (10080, 1.0, 'idle'): [0, 0.0, None, None, 10.0, 0, 0, 60.0],
 (10080, 1.0, 'care'): [0, 0.0, None, None, 0.0, 0, 0, 60.0],
 (10080, 1.0, 'extract'): [9, 23.0, 0.0, 0.0, 0.0, 1530, 60, 0.0],
 (10080, 1.0, 'balance'): [0, 0.0, None, None, 0.0, 1224, 51, 18.0]}
def check_baseline(rows):
    for x in rows:
        if x["tag"]!="baseline": continue
        got=[x["alive"],round(x["H_all"],1),round(x["W_live"],1) if x["W_live"] is not None else None,
            round(x["F_live"],1) if x["F_live"] is not None else None,round(x["water_l"],1),
            x["work_min"],x["trips"],round(x["expired_water_l"],1)]
        assert got==BASELINE[(x["minute"],x["supply"],x["policy"])],(got,x)
    print("24/24 baseline checkpoints matched",flush=True)

def isolated_exploit():
    # Same initial H=90, W=0 and same one 250 ml portion; only timing changes.
    result=[]
    for timing in (0,118):
        h,w=90.,0.; zero=0
        for t in range(120):
            if t==timing:w+=250/20
            w=max(0,w-.045); h-=max(0,25-w)*.0015; zero+=w==0
        result.append((timing,h,w,zero))
    assert result[0][1]>result[1][1] and result[0][2]<result[1][2]
    return result

def emergency_configs():
    for supply,p,mode in itertools.product((.3,.6,1),("paced_critical","paced_health","paced_zero"),("standard","refined")):
        yield Config(p,supply,cap=5,water_threshold=35 if mode=="refined" else 25,
            food_threshold=10 if mode=="refined" else 15,buffer=180 if mode=="refined" else 720,
            priority="risk",window_priority=True,tag="emergency_"+mode)

def main():
    out=sys.argv[1] if len(sys.argv)>1 else "metropunk_v03_results.csv"
    rows=[]; cache={}; calls=0
    def append(c, group, cached=False):
        nonlocal calls
        key=Config(**{**asdict(c),"tag":""})
        if cached and key in cache: res=cache[key]
        else:
            res=simulate(c);calls+=1
            if cached:cache[key]=res
        for t,r in res.items():group.append({**asdict(c),**r})
    for c in configs():
        append(c,rows,cached=True)
        if len(rows)%20==0: print("rows",len(rows),"executed",calls,flush=True)
    check_baseline(rows)
    refined=[]
    for c in refinements():append(c,refined)
    best=max((r for r in refined if r["minute"]==T),key=lambda x:(x["adequate"],x["alive"],x["H_all"]))
    for supply,damage in itertools.product((.3,.6,1),(.75,1,1.25)):
        cfg={k:best[k] for k in asdict(Config("paced"))}
        cfg.update(supply=supply,damage_scale=damage,tag="best_robust")
        append(Config(**cfg),refined)
    rows+=refined
    for c in emergency_configs():append(c,rows)
    assert len(rows)==466 and calls==218
    assert all(x["adequate"]<=x["alive"] for x in rows)
    with open(out,"w",newline="") as f:
        wr=csv.DictWriter(f,fieldnames=list(rows[0])); wr.writeheader(); wr.writerows(rows)
    print("FINISHED",len(rows),"rows,",calls,"executed runs;",len({tuple(x[k] for k in asdict(Config("paced")) if k!="tag") for x in rows}),"distinct configurations",flush=True)
    print("ISOLATED EXPLOIT",isolated_exploit(),flush=True)

if __name__=="__main__": main()

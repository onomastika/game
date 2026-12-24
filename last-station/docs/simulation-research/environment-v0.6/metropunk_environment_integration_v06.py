"""Experimental MetroPunk integration: Environment v0.5, Human v0.2,
Resource v0.10 finite-source/target policies (optional risk cache from v0.8/9); M03 v0.2/Core v0.1 task contract.
Game-only synthetic fixture, not an engineering or physiology model.
Python 3.10+, NumPy. No changes to source models or approved geometry.
"""
import json, math, random, itertools, collections
from pathlib import Path
from dataclasses import dataclass, replace
import numpy as np

# Environment v0.5 exact reduced graph/coefficient fixture.
V=np.array([8.,2.,3.,3.,1.,1.])
EDGES=[(0,1,.8),(0,4,.8),(0,5,.8),(4,2,1.),(5,3,1.)]
CAP=np.array([10,4,6,6,4,4])
NAMES=('A','B','C','D','E','F')
NEXT=np.full((6,6),-1,dtype=int)
for start in range(6):
    q=collections.deque([start]); NEXT[start,start]=start
    while q:
        i=q.popleft()
        for a,b,_ in EDGES:
            j=b if a==i else a if b==i else -1
            if j>=0 and NEXT[start,j]<0:
                NEXT[start,j]=j if i==start else NEXT[start,i]; q.append(j)
assert (NEXT>=0).all()
# One edge = 5 test minutes, not a claim about lengths of station.
TASKS=('vent','cache1','cache2','risk','late','aid')
ZONE=(2,1,4,3,1,-1)
OPEN=(0,1,2,0,24,0)
DEADLINE=(24,4,8,3,48,168)
WORK=(12.,1/3,1/3,1/3,1/3,.5)
LIMIT=(3,2,2,2,3,1)
POLICIES={
 'idle':((), 'fixed',False),
 'shelter':((), 'fixed',True),
 'vent_first':((0,1,2,3,4,5),'adaptive',True),
 'water_first':((3,1,2,4,0,5),'adaptive',True),
 'care_first':((5,1,2,3,4,0),'adaptive',True),
 'balanced':((1,3,5,2,0,4),'adaptive',True),
 'balanced_fixed':((1,3,5,2,0,4),'fixed',True),
 'balanced_reserve':((1,3,5,2,0,4),'reserve',True),
 'balanced_high':((1,3,5,2,0,4),'high',True),
 'balanced_forecast':((1,3,5,2,0,4),'forecast',True),
 'balanced_emergency':((1,3,5,2,0,4),'emergency',True),
}
@dataclass(frozen=True)
class P:
    n:int=18
    workers:int=6
    water:float=15.
    food:float=20000.
    med:int=5
    late:float=160.
    exchange:float=1.
    source:float=1.
    smoke_damage:float=1.
    hazard:float=1.
    heat:float=0.
    vent_rate:float=1.2
    thermal_damage:float=1.
    injury:float=1.
    round_hours:float=6
    risk:bool=True
    # Additional isolated sensitivity: original resource damage, not primary.
    duplicate_damage:bool=False
    no_env:bool=False
    thermal_extra:bool=True
    smooth_injury:bool=False
    instant_routine:bool=False

def smoke_step(s, dt, p, repaired, t):
    q=np.zeros(6); q[2]=.45*p.source if t<8-1e-9 else 0
    r=np.full(6,.04); r[2]+=p.vent_rate if repaired else 0
    conduct=np.zeros(6)
    for i,j,g in EDGES:
        conduct[i]+=g*p.exchange/V[i]; conduct[j]+=g*p.exchange/V[j]
    n=max(1,int(np.ceil(dt*max(conduct+q+r))))
    for _ in range(n):
        ds=q*(100-s)-r*s
        for i,j,g in EDGES:
            flux=g*p.exchange*(s[j]-s[i]); ds[i]+=flux/V[i]; ds[j]-=flux/V[j]
        s=s+dt/n*ds
    return s

def env_rates(s,t,hazard,p):
    if p.no_env:return np.zeros(6),np.zeros(6)
    return ((.15*np.maximum(0,16-t)+.2*np.maximum(0,t-28))*p.thermal_damage
        +.06*s*p.smoke_damage+.04*hazard), .15*np.maximum(0,t-28)*p.thermal_extra

def equal_or_fill(level,cap,budget,adaptive):
    # Water-filling / equal additions with redistribution of saturation.
    lo=min(0.,float(np.min(level))) if adaptive else 0.;hi=200.
    for _ in range(28):
        mid=(lo+hi)*.5
        x=np.minimum(cap,np.maximum(0,mid-level if adaptive else mid))
        if sum(x)<=budget:lo=mid
        else:hi=mid
    return np.minimum(cap,np.maximum(0,lo-level if adaptive else lo))

def projected_loss(level,rate,threshold,coefficient,r):
    # Human v0.3 discrete ramp integral, constant current rate to next issue.
    n=round(r*60); rr=np.maximum(1e-12,np.asarray(rate)/60)
    def ramp(a):
        k=np.clip(np.floor(-a/rr),0,n)
        return a*(n-k)+rr*(n*(n+1)-k*(k+1))/2
    return np.maximum(0,coefficient/(threshold*60)*(ramp(threshold-level)-ramp(-level)))

def allocations(policy,stock,h,f,w,a,b,ext,damage,live,round_hours,remaining_hours):
    # Human conversions ONLY, v10 caps 3 L / 3000 kcal per day.
    # Fixed v10 gives equal share bounded by expected decay and saturation.
    r=round_hours; out=np.zeros((len(h),2))
    for k,level,rate,conv,threshold,coefficient,daily in (
        (0,w,b+ext,40.,25,2.5,3.),(1,f,a,.03,20,.25,3000.)):
        if policy=='fixed':
            cap=np.minimum(np.maximum(0,100-level+rate*r),np.minimum(rate*r,daily*r/24*conv))*live
            add=np.minimum(cap,stock[k]*conv/max(1,sum(live)))
        elif policy in ('forecast','emergency'):
            target=np.minimum(100.,threshold+rate*r)
            cap=np.minimum(np.maximum(0,target-level),daily*r/24*conv)*live
            budget=min(stock[k]*conv,stock[k]*r/max(r,remaining_hours)*conv)
            weights=np.where(live,projected_loss(level,rate,threshold,coefficient,r)/np.maximum(h,1e-9),0.)
            lo=0.;hi=1e8
            for _ in range(32):
                mid=(lo+hi)/2
                if np.minimum(cap,mid*weights).sum()<=budget:lo=mid
                else:hi=mid
            add=np.minimum(cap,lo*weights)
            left=max(0,budget-sum(add))
            # v03-inspired residual budget leveling; common cap retained.
            add+=equal_or_fill(level+add,cap-add,left,True)
        else:
            base={'adaptive':40,'reserve':30,'high':80}[policy]
            target=base if k==0 else max(15,base/2)
            projected=level-rate*r
            cap=np.minimum(np.maximum(0,target-projected),daily*r/24*conv)*live
            # v10 water filling of projected end-of-period levels, with individual need.
            add=equal_or_fill(projected,cap,stock[k]*conv,True)
        out[:,k]=add/conv
    if policy=='emergency':
        remaining=np.maximum(0,stock[:2]-out.sum(axis=0))
        def loss(i,ww,ff):
            return float(damage[i]*r+projected_loss(ww,b[i]+ext[i],25,2.5,r)+projected_loss(ff,a[i],20,.25,r))
        for i in sorted(np.where(live)[0],key=lambda i:(h[i],i)):
            ww=min(100,w[i]+40*out[i,0]);ff=min(100,f[i]+.03*out[i,1])
            if loss(i,ww,ff)<h[i]-1e-8:continue
            mw=min(remaining[0],max(0,min(100,25+(b[i]+ext[i])*r)-ww)/40)
            mf=min(remaining[1],max(0,min(100,20+a[i]*r)-ff)/.03)
            goal=h[i]-min(1.,h[i]/2)
            if loss(i,ww+40*mw,ff+.03*mf)>goal+1e-8:continue
            if loss(i,ww+40*mw,ff)<=goal:
                l=0.;u=mw
                for _ in range(24):
                    mid=(l+u)/2
                    if loss(i,ww+40*mid,ff)<=goal:u=mid
                    else:l=mid
                mw=u;mf=0.
            else:
                l=0.;u=mf
                for _ in range(24):
                    mid=(l+u)/2
                    if loss(i,ww+40*mw,ff+.03*mid)<=goal:u=mid
                    else:l=mid
                mf=u
            out[i]+=mw,mf;remaining-=mw,mf
    assert (out>=-1e-8).all() and (out.sum(axis=0)<=stock[:2]+1e-6).all()
    return out

def run(p=P(),strategy='balanced',step=5,trace=False,horizon=168):
    # Minute-aligned events; 5min sweep rounds meal/medical completion upward;
    # minute convergence probes address the approximation. 24h is snapshot in SAME 168h run.
    assert horizon in (24,168) and step in (1,5) and p.n in (18,20) and 1<=p.workers<=p.n-5
    n=p.n; dt=step/60; order,policy,managed=POLICIES[strategy]
    h=np.r_[np.full(n-5,100.),np.clip(np.array([12.,20,35,50,65])*p.injury,1,100)]
    f=np.full(n,80.);w=np.full(n,80.); initial_h=h.copy()
    loc=np.array([0]*10+[1]*4+[2]*((n-14)//2)+[3]*(n-14-(n-14)//2))
    dest=loc.copy();nxt=loc.copy();travel=np.zeros(n,int);assignment=np.full(n,-1,int)
    # The graph defines travel; "capacity" refers to organized rest, not physical occupancy.
    rest=np.zeros(n,bool)
    stock=np.array([p.water,p.food,float(p.med)]);initial=stock.copy()
    sources=np.array([[0.,0,0],[6.,6000,0],[5.,8000,2],[8. if p.risk else 0.,0,0],[p.late,p.late*1000,0],[0,0,0]])
    whole=initial+sources.sum(axis=0)
    used=np.zeros(3);expired=np.zeros(3);stranded=np.zeros(3); waste=np.zeros(2)
    cargo=np.zeros((n,3));carrying=np.zeros(n,bool);cargo_task=np.full(n,-1,int)
    progress=np.zeros(5);load_progress=np.zeros(n);trip_count=0;complete=[None]*5; delivered=[None]*5; missed=set()
    # Single medical slot, actual worker and patient required; reserve dose implicitly.
    patient=-1;medic=-1;med_progress=0.;treats=[]
    meal=np.zeros((n,2));meal_time=np.zeros(n,int)
    s=np.array([0.,0,60,0,20,0]);temp=np.array([22.,20,18,18,12,12])
    target=np.array([20.,20,18,18,10,10])+p.heat
    hazard=np.minimum(100,np.array([0.,0,0,80,20,40])*p.hazard)
    env_damage=0.; deprivation=0.; work=0.; move_time=0.; booked=0.; treatment_work=0.; meal_time_used=0.
    death_times=[];daily=[];events=[]; checks=0
    first_empty=[None,None]
    def go(i,z):
        # Never teleport or retarget mid-edge; route may change only at planning.
        if travel[i]==0:dest[i]=z
    def snapshot(minute):
        live=h>1e-9
        return dict(hour=minute/60,alive=int(sum(live)),health_sum=float(sum(h)),health_alive=float(np.mean(h[live])) if live.any() else None,
            min_health=float(min(h[live])) if live.any() else None,food_alive=float(np.mean(f[live])) if live.any() else None,
            water_alive=float(np.mean(w[live])) if live.any() else None,stock=stock.tolist(),
            source_left=sources.sum(axis=0).tolist(),cargo=cargo.sum(axis=0).tolist(),expired=expired.tolist(),stranded=stranded.tolist(),
            consumed=used.tolist(),work=work,move=move_time,booked=booked,treatment_work=treatment_work,
            meal_time=meal_time_used,env_damage=env_damage,deprivation=deprivation,
            completed=list(complete),delivered=list(delivered),treatments=len(treats),trips=trip_count,missed=sorted(missed))
    for minute in range(0,horizon*60,step):
        t=minute/60;end=(minute+step)/60;live=h>1e-9
        if not live.any():
            # Freeze physical simulation on total loss, report later requested horizon as terminal.
            while len(daily)<horizon//24:daily.append(snapshot((len(daily)+1)*1440))
            break
        for k in range(1,5):
            if t>=DEADLINE[k]-1e-9 and complete[k] is None and k not in missed and sources[k].any():
                missed.add(k);expired+=sources[k];sources[k]=0
        if t>=DEADLINE[0]-1e-9 and complete[0] is None:missed.add(0)
        s2=smoke_step(s,dt,p,complete[0] is not None,t)
        t2=temp+(target-temp)*(1-math.exp(-.12*dt))
        d,e=env_rates((s+s2)/2,(temp+t2)/2,hazard,p)
        if minute%60==0 and managed:
            old=assignment.copy();assignment[:]=-1
            enroute=live&(travel>0)&(old>=0)&~carrying
            assignment[enroute]=old[enroute]
            available=set(i for i in range(p.workers) if live[i] and not carrying[i] and travel[i]==0)
            # Preserve current patient when feasible, otherwise cancel and release implicit reservation.
            if patient>=0 and (not live[patient] or not live[medic] or carrying[medic]):
                patient=medic=-1;med_progress=0.
            if patient>=0:
                available.discard(patient);available.discard(medic);assignment[medic]=5
                go(medic,int(loc[patient]))
            for k in order:
                if k==5:
                    if patient>=0 or stock[2]<1 or not available:continue
                    candidates=[i for i in range(n) if live[i] and h[i]<30 and not carrying[i] and travel[i]==0 and assignment[i]<0]
                    candidates.sort(key=lambda i:(h[i],i))
                    for q in candidates:
                        staff=[i for i in available if i!=q]
                        if not staff:continue
                        patient=q;medic=max(staff,key=lambda i:(h[i],-i));med_progress=0;go(patient,int(loc[patient]))
                        available.discard(q);available.remove(medic);assignment[medic]=5;go(medic,int(loc[q]));break
                    continue
                if complete[k] is not None or k in missed or t<OPEN[k] or t>=DEADLINE[k] or (k==4 and p.late==0):continue
                if k>0 and not sources[k].any():continue
                chosen=sorted(available,key=lambda i:(old[i]!=k,-h[i],i))[:LIMIT[k]]
                for i in chosen:available.remove(i);assignment[i]=k;go(i,ZONE[k])
            # Rest placement is a player command policy; no teleports, no injury tag.
            # Fixed ID tie-break, protect weakest with lowest instantaneous exposure.
            free=[i for i in range(n) if live[i] and assignment[i]<0 and not carrying[i] and i!=patient and travel[i]==0]
            free.sort(key=lambda i:(h[i],i))
            load_progress[assignment!=old]=0
            # Reserve slots of stationary non-free resting persons? assigned personnel/patient not resting.
            slots=[z for z in sorted(range(6),key=lambda z:(d[z]+e[z]*.2,z)) for _ in range(CAP[z])]
            rest[:]=False
            for i,z in zip(free,slots):go(i,z);rest[i]=True
        # Continue routes along explicit graph; each edge consumes its own time.
        for i in np.where(live & (travel==0) & (loc!=dest))[0]:
            nxt[i]=NEXT[loc[i],dest[i]];travel[i]=5
        moving=(travel>0)&live
        dperson=np.where(moving,(d[loc]+d[nxt])*.5,d[loc])
        eperson=np.where(moving,(e[loc]+e[nxt])*.5,e[loc])
        validjob=(assignment>=0)&(assignment<5)&live
        activework=validjob&~moving&(loc==np.array(ZONE)[np.clip(assignment,0,5)])
        for k in range(5):
            if complete[k] is not None or k in missed:activework[assignment==k]=False
        atmed=np.zeros(n,bool)
        if patient>=0 and live[patient] and live[medic] and not moving[patient] and not moving[medic] and loc[patient]==loc[medic]:
            atmed[medic]=True;atmed[patient]=True
        med_work=atmed.copy()
        if patient>=0:med_work[patient]=False
        working=activework|med_work|carrying
        resting=rest&~moving&~working&live
        a=np.where(working&~moving,3.75,np.where(resting,2.,2.5))
        b=np.where(working&~moving,6.,np.where(resting,3.,4.))
        # Resource v0.10 policy transformed to 6h batches (or 15min control).
        # Pooled group stock abstracts distribution logistics; meal/drink time is exclusive.
        if minute%(p.round_hours*60)==0:
            assert not (meal_time>0).any()
            meal=allocations(policy,stock,h,f,w,a,b,eperson,dperson,live,p.round_hours,horizon-t)
            duration=np.where(meal[:,0]>1e-8,2,0)+np.where(meal[:,1]>1e-8,5,0)
            meal_time=np.zeros(n,int) if p.instant_routine else duration.astype(int)
        eating=(meal_time>0)&live
        # No work/travel during routine. Coarse step rounds 2/7 min up.
        resting=resting&~eating; a=np.where(eating,2.5,a);b=np.where(eating,4.,b)
        efficiency=np.minimum.reduce([np.ones(n),h/70,(f+30)/60,(w+20)/60])
        # Human v0.2 tested order: F/W decline first, then loss/recovery. No duplicate resource loss.
        fn=np.where(live,np.maximum(0,f-a*dt),f)
        wn=np.where(live,np.maximum(0,w-(b+eperson)*dt),w)
        df=.25*np.maximum(0,1-fn/20);dw=2.5*np.maximum(0,1-wn/25)
        recovery=.25*(resting&(h>=30)&(fn>=50)&(wn>=50))
        if p.duplicate_damage:
            # Negative control, intentionally wrong: legacy resource deficiency again.
            df=df+.03*np.maximum(0,15-fn)
            dw=dw+.08*np.maximum(0,30-wn)
        injury_loss=(.25*np.maximum(0,(70-h)/40)+1.25*np.maximum(0,(30-h)/30)) if p.smooth_injury else np.zeros(n)
        raw=h+(recovery-df-dw-injury_loss-dperson)*dt
        hn=np.where(live,np.clip(raw,0,100),0.)
        hn[hn<1e-9]=0;survive=hn>0
        dead=live&~survive
        for i in np.where(dead)[0]:death_times.append([int(i),end])
        env_damage+=float(np.sum(dperson[live])*dt);deprivation+=float(np.sum((df+dw)[live])*dt)
        # Productive labour plus bounded individual M03 loads. A load is
        # at most 2 L OR 2,000 kcal OR 2 medicine units, one courier.
        booked+=float(sum(live&((assignment>=0)|carrying))*dt)
        eligible_work=activework&~eating&survive
        for k in range(5):
            if complete[k] is not None or k in missed or end>DEADLINE[k]+1e-9:continue
            staff=np.where(eligible_work&(assignment==k))[0]
            if k==0:
                value=float(np.sum(efficiency[staff])*dt)
                q=min(value,WORK[k]-progress[k]);progress[k]+=q;work+=q
                if progress[k]>=WORK[k]-1e-8 and len(staff):
                    complete[k]=end;delivered[k]=end;assignment[assignment==k]=-1
                continue
            for i in staff:
                if not sources[k].any():break
                q=min(float(efficiency[i]*dt),WORK[k]-load_progress[i])
                load_progress[i]+=q;work+=q
                if load_progress[i]>=WORK[k]-1e-8:
                    # Medical stock first if available; then least coverage of water/food.
                    cov=(stock[:2]+cargo.sum(axis=0)[:2])/np.array([max(1,sum(live))*1.8,max(1,sum(live))*1600])
                    kinds=[j for j in (0,1) if sources[k,j]>1e-9]
                    kind=2 if sources[k,2]>0 else min(kinds,key=lambda j:(cov[j],j))
                    amount=min(sources[k,kind],(2.,2000.,2.)[kind])
                    cargo[i,kind]=amount;sources[k,kind]-=amount
                    carrying[i]=True;cargo_task[i]=k;assignment[i]=-1;rest[i]=False;go(i,0);load_progress[i]=0
                    if not sources[k].any():
                        complete[k]=end;assignment[assignment==k]=-1
                        break
        if patient>=0:
            if not survive[patient] or not survive[medic]:
                assignment[medic]=-1;patient=medic=-1;med_progress=0.
            elif atmed[medic] and not eating[patient] and not eating[medic]:
                q=min(float(efficiency[medic]*dt),.5-med_progress);med_progress+=q;treatment_work+=q
                if med_progress>=.5-1e-8:
                    assert stock[2]>=1
                    stock[2]-=1;used[2]+=1;hn[patient]=min(100,hn[patient]+15)
                    treats.append([end,int(patient)]);assignment[medic]=-1;patient=medic=-1;med_progress=0.
        # Meal reserve realized atomically only after survival. No waste issue beyond cap.
        meal_time_used+=float(sum(eating)*dt)
        meal_time=np.maximum(0,meal_time-step*eating)
        done=(meal_time==0)&(meal.sum(axis=1)>0)&survive
        for i in np.where(done)[0]:
            q=np.array([min(meal[i,0],(100-wn[i])/40),min(meal[i,1],(100-fn[i])/.03)])
            stock[:2]-=q;used[:2]+=q;wn[i]+=40*q[0];fn[i]+=.03*q[1];meal[i]=0
        meal[dead]=0;meal_time[dead]=0
        # Fix physical location only after edge arrival. No work during that edge interval.
        moved=moving&~eating&survive
        move_time+=float(sum(moved)*dt);travel[moved]-=step
        arrived=moved&(travel<=0);loc[arrived]=nxt[arrived];travel[arrived]=0
        for i in np.where(carrying)[0]:
            if dead[i]:
                stranded+=cargo[i];cargo[i]=0;carrying[i]=False;cargo_task[i]=-1
            elif survive[i] and loc[i]==0 and travel[i]==0 and dest[i]==0:
                k=int(cargo_task[i]);stock+=cargo[i];cargo[i]=0;carrying[i]=False;delivered[k]=end;cargo_task[i]=-1;trip_count+=1
                if complete[k] is None and k not in missed and end<DEADLINE[k]-1e-9 and sources[k].any():
                    # Same command continues finite trips; next hourly plan may reassign.
                    assignment[i]=k;go(i,ZONE[k])
        h,f,w=hn,fn,wn;s,temp=s2,t2
        for k in range(2):
            if stock[k]<1e-7 and first_empty[k] is None:first_empty[k]=end
        # Core invariants checked every step.
        assert (h[~live]==0).all() and (h>=0).all() and (h<=100+1e-7).all()
        assert (f>=-1e-7).all() and (f<=100+1e-7).all() and (w>=-1e-7).all() and (w<=100+1e-7).all()
        assert (stock>=-1e-6).all() and np.max(np.abs(whole-stock-used-expired-stranded-sources.sum(axis=0)-cargo.sum(axis=0)))<1e-5
        assert (s>=-1e-8).all() and (s<=100+1e-8).all()
        assert not np.any(carrying&(assignment>=0))
        assert np.all(meal.sum(axis=0)<=stock[:2]+1e-6)
        assert patient<0 or (patient!=medic and assignment[patient]<0 and assignment[medic]==5)
        assert work+treatment_work<=p.workers*end+1e-6
        checks+=1
        if (minute+step)%1440==0:daily.append(snapshot(minute+step))
    assert len(daily)==horizon//24
    return dict(daily=daily,death_times=death_times,first_empty=first_empty,checks=checks,treats=treats,initial_h=initial_h.tolist(),final_h=h.tolist(),final_f=f.tolist(),final_w=w.tolist())

def rank(r,day):
    d=r['daily'][day-1]
    return (d['alive'],round(d['health_sum'],4))
def pars(r,day):
    d=r['daily'][day-1];return (d['alive'],d['health_sum'],*d['stock'])
def dominates(a,b,day):
    x,y=pars(a,day),pars(b,day)
    return all(i>=j-1e-6 for i,j in zip(x,y)) and any(i>j+1e-6 for i,j in zip(x,y))

def validate_kernels():
    # 100 isolated conservation/order/bounds checks on exchange, with no sources/removal.
    rng=np.random.default_rng(20261224)
    err=0.
    for _ in range(100):
        x=rng.uniform(0,100,6);scale=float(rng.uniform(.1,5))
        # simultaneous conservative mix, substeps as v0.5; validate isolated kernel
        cond=np.zeros(6)
        for i,j,g in EDGES:
            cond[i]+=g*scale/V[i];cond[j]+=g*scale/V[j]
        n=max(1,int(np.ceil(.5*max(cond))))
        old=float(V@x)
        for _ in range(n):
            delta=np.zeros(6)
            for i,j,g in EDGES:
                flux=g*scale*(x[j]-x[i]);delta[i]+=flux/V[i];delta[j]-=flux/V[j]
            x=x+.5/n*delta
        err=max(err,abs(V@x-old));assert min(x)>=-1e-8 and max(x)<=100+1e-8
    assert err<1e-9
    # Verify predicted deprivation integral against actual minute loop.
    worst=0.
    for T,c in [(20,.25),(25,2.5)]:
        for rate in (2,3,4,6,9):
            x=np.linspace(0,100,101);cur=x.copy();total=np.zeros_like(cur)
            for _ in range(360):
                cur=np.maximum(0,cur-rate/60);total+=c*np.maximum(0,1-cur/T)/60
            worst=max(worst,float(np.max(np.abs(total-projected_loss(x,rate,T,c,6)))))
    assert worst<1e-9
    # Verify v10-adapted allocation with all projected states negative / zero stock.
    z=np.zeros(18);one=np.ones(18);h=np.full(18,50.)
    for pol in ('fixed','adaptive','reserve','high','forecast','emergency'):
        a=allocations(pol,np.zeros(3),h,z,z,one*2,one*3,z,z,one.astype(bool),6,168)
        assert np.max(np.abs(a))<1e-7
    # Comparison to stored v0.5 smoke function if original file beside this one.
    parity=None
    try:
        import metropunk_environment_v05 as old
        parity=0.
        for tick in range(100):
            x=rng.uniform(0,100,6)
            p=P(exchange=float(rng.uniform(.1,4)),source=float(rng.uniform(.3,2)),vent_rate=1.2)
            a=smoke_step(x,.25,p,tick%2==0,tick*.25)
            b=old.smoke_step(x,.25,old.Params(exchange=p.exchange,source=p.source,vent_rate=p.vent_rate),tick%2==0,tick*.25)
            parity=max(parity,float(np.max(np.abs(a-b))))
        assert parity<1e-10
    except ImportError:pass
    return dict(conservation_max_error=err,forecast_max_error=worst,zero_stock_policies=6,v05_parity=parity)

def main():
    p=P(); names=list(POLICIES)
    # Exact paired grid: same initial world, source quantities, weather and workload.
    cases=[]
    for late,workers,heat,source in itertools.product((0,80,160),(4,8),(0,12),(.7,1.5)):
        cases.append(replace(p,late=late,workers=workers,heat=heat,source=source))
    data={'tests':validate_kernels(),'fixture':p.__dict__,'baseline':{},'cases':[],'minute':{},'ablation':{},'controls':{}}
    for name in names:data['baseline'][name]=run(p,name,step=5)
    print('baseline done',flush=True)
    for j,case in enumerate(cases):
        data['cases'].append(dict(params=case.__dict__,results={n:run(case,n) for n in names}))
        if (j+1)%6==0:print('grid',j+1,'/',len(cases),flush=True)
    for name in ['idle','vent_first','water_first','balanced','balanced_emergency']:
        data['minute'][name]=run(p,name,1)
    for factor,case in [('no_environment',replace(p,no_env=True)),('no_smoke',replace(p,smoke_damage=0)),('no_hazard',replace(p,hazard=0)),('no_temp_health',replace(p,thermal_damage=0)),('duplicate_resource_damage',replace(p,duplicate_damage=True))]:
        data['ablation'][factor]={n:run(case,n) for n in ['idle','vent_first','water_first','balanced','balanced_emergency']}
    for label,case in [('resource20',replace(p,n=20)),('hourly_issues',replace(p,round_hours=1)),('no_optional_risk',replace(p,risk=False)),('high_initial_water',replace(p,water=45)),('low_injury_health',replace(p,injury=.5)),('high_heat',replace(p,heat=18)),('high_heat_no_thermal',replace(p,heat=18,thermal_damage=0,thermal_extra=False)),('oversupply_240',replace(p,late=240)),('mid_supply_80',replace(p,late=80))]:
        data['controls'][label]={n:run(case,n) for n in ['idle','vent_first','water_first','balanced','balanced_emergency']}
    # Legacy 15min issues separate, run only bounded baseline control, 15min batch vs 6h.
    # round_hours=0.25 is allowed numerically.
    data['controls']['15min_issues']={n:run(replace(p,round_hours=.25),n) for n in ['balanced','balanced_fixed']}
    for day in [1,7]:
        agg={}
        for n in names:
            rs=[c['results'][n] for c in data['cases']]
            agg[n]=dict(avg_alive=float(np.mean([r['daily'][day-1]['alive'] for r in rs])),
                avg_health=float(np.mean([r['daily'][day-1]['health_sum'] for r in rs])),
                best_or_tied=sum(rank(c['results'][n],day)==max(rank(r,day) for r in c['results'].values()) for c in data['cases']),
                first_alive=sum(c['results'][n]['daily'][day-1]['alive']==max(r['daily'][day-1]['alive'] for r in c['results'].values()) for c in data['cases']),
                pareto=sum(not any(dominates(r,c['results'][n],day) for r in c['results'].values()) for c in data['cases']),
                all_survive=sum(r['daily'][day-1]['alive']==p.n for r in rs),total_loss=sum(r['daily'][day-1]['alive']==0 for r in rs))
        data[f'aggregate_day{day}']=agg
    out=Path(__file__).with_name('metropunk_environment_integration_v06_results.json')
    out.write_text(json.dumps(data,indent=2))
    print('written',out,flush=True)
def extra_24():
    out=Path(__file__).with_name('metropunk_environment_integration_v06_results.json')
    data=json.loads(out.read_text())
    # Distinguish "day 1 of a seven-day plan" from an actual 24-hour plan.
    data['standalone_24']={n:run(P(),n,1,horizon=24) for n in POLICIES}
    for n in ['balanced_fixed','balanced_high']:
        data['minute'][n]=run(P(),n,1)
    data['controls']['directed_minute']={n:run(replace(P(),workers=4,source=1.5),n,1) for n in ['vent_first','water_first','care_first','balanced','balanced_fixed']}
    data['controls']['smooth_injury_candidate']={n:run(replace(P(),smooth_injury=True),n) for n in ['vent_first','balanced','balanced_fixed','balanced_emergency']}
    for tag,instant in [('quarter_hour_timed_minute',False),('quarter_hour_instant_minute',True)]:
        data['controls'][tag]={n:run(replace(P(),round_hours=.25,instant_routine=instant),n,1) for n in ['balanced','balanced_fixed']}
    out.write_text(json.dumps(data,indent=2))
    print('standalone 24h plans written',flush=True)
def minute_grid():
    out=Path(__file__).with_name('metropunk_environment_integration_v06_results.json')
    data=json.loads(out.read_text())
    cases=[]
    # Recheck all high-supply grid conditions for key policies, plus marginal 80-L cases.
    for workers,heat,source in itertools.product((4,8),(0,12),(.7,1.5)):
        p=replace(P(),workers=workers,heat=heat,source=source)
        cases.append(dict(params=p.__dict__,results={n:run(p,n,1) for n in ['vent_first','water_first','balanced','balanced_fixed','balanced_high']}))
        print('minute high-supply grid',len(cases),'/8',flush=True)
    for source in (.7,1.5):
        p=replace(P(),late=80,workers=8,source=source)
        cases.append(dict(params=p.__dict__,results={n:run(p,n,1) for n in ['balanced_fixed','balanced_high','balanced_forecast','balanced_emergency']}))
    data['minute_grid']=cases
    out.write_text(json.dumps(data,indent=2))
    print('minute grid written',flush=True)
if __name__=='__main__':
    import sys
    if '--minute-grid' in sys.argv:minute_grid()
    elif '--extra24' in sys.argv:extra_24()
    else:
        main();extra_24();minute_grid()

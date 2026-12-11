'use strict';
// OpenProfileAudit — real server (Node.js, zero dependencies). Serves UI + audit API.
const http=require('http'),fs=require('fs'),path=require('path');
const TOOL={"name": "OpenProfileAudit", "slug": "openprofileaudit"};
const PORT=process.env.PORT||3000;
const DATA=path.join(__dirname,'data'),HIST=path.join(DATA,'history.json');

function audit(slug,v){
 v=v||{}; var score=100,issues=[],good=[],metrics={};
 function n(k){var x=parseFloat(v[k]);return isNaN(x)?0:x;}
 function s(k){return (v[k]==null?'':String(v[k])).trim();}
 function cut(p,m){score-=p;issues.push(m);}
 function ok(m){good.push(m);}
 function pct(a,b){return b>0?Math.round(a/b*1000)/10:0;}
 function tags(t){return (t.match(/#[\p{L}\p{N}_]+/gu)||[]).map(function(x){return x.toLowerCase();});}
 function hasCTA(t){return /(follow|save|share|comment|dm|link in bio|tap|click|subscribe|join|download|buy|order|check)/i.test(t);}
 function hookCheck(h){
   if(!h){cut(25,'No hook. The first line decides everything — add a curiosity hook.');return;}
   if(h.length<15)cut(10,'Hook is too short/vague: "'+h+'". Add a specific promise or number.');
   if(/\d/.test(h))ok('Hook has a number — specific hooks stop the scroll.');else cut(8,'Hook has no number or specific detail. "3 mistakes" beats "mistakes".');
   if(/(stop|never|mistake|secret|why|how|nobody|wrong|free|before|after|truth)/i.test(h))ok('Hook uses a curiosity trigger word.');else cut(8,'Hook lacks a curiosity trigger (mistake, secret, why, stop, never...).');
   if(h.length>90)cut(8,'Hook is long ('+h.length+' chars). Keep the on-screen hook under ~60 chars.');
 }
 function tagCheck(t,followers){
   var tg=tags(t);metrics.hashtagCount=tg.length;
   var generic=['#love','#instagood','#photooftheday','#follow','#like4like','#fyp','#viral','#explorepage','#instadaily','#beautiful'];
   var bad=tg.filter(function(x){return generic.indexOf(x)>=0;});
   if(tg.length===0)cut(12,'No hashtags. Add 5-15 niche hashtags for discovery.');
   else if(tg.length<5)cut(6,'Only '+tg.length+' hashtags. Use 8-15 mixed-size niche tags.');
   else if(tg.length>25)cut(8,tg.length+' hashtags looks spammy. 8-15 focused tags work better.');
   else ok(tg.length+' hashtags — healthy count.');
   if(bad.length)cut(Math.min(15,bad.length*4),'Generic/banned-style tags hurt discovery: '+bad.join(' ')+'. Replace with niche tags.');
   var uniq={};tg.forEach(function(x){uniq[x]=1;});
   if(Object.keys(uniq).length<tg.length)cut(5,'Duplicate hashtags found — remove repeats.');
 }
 function engGrade(er){metrics.engagementRate=er;
   if(er>=6)ok('Engagement rate '+er+'% is excellent.');
   else if(er>=3)ok('Engagement rate '+er+'% is healthy.');
   else if(er>=1)cut(15,'Engagement rate '+er+'% is low. Post save-worthy content and reply to every comment.');
   else if(er>0)cut(30,'Engagement rate '+er+'% is critical. Your audience is not responding — change content pillars.');
 }
 switch(slug){
 case 'openprofileaudit':{
   var bio=s('bio'),fol=n('followers'),fing=n('following');
   if(!s('username'))cut(10,'No username entered.');
   if(/[\d_.]{3,}/.test(s('username')))cut(8,'Username has many dots/numbers — hard to remember and search.');
   if(!s('displayName'))cut(10,'Empty display name. Put your niche keyword in the name field for search.');
   if(bio.length<40)cut(20,'Bio is too short ('+bio.length+' chars). Say who you help + proof + CTA in 3 lines.');
   else if(bio.length>150)cut(5,'Bio near the 150-char limit — trim to 3 sharp lines.');
   else ok('Bio length is in the sweet spot.');
   if(!hasCTA(bio))cut(12,'Bio has no call to action (follow, DM, link below...).');
   if(s('hasPhoto')!=='yes')cut(15,'No clear profile photo. A close-up face builds instant trust.');
   else ok('Profile photo present.');
   if(!s('link'))cut(10,'No link in bio — you are wasting profile traffic.');
   if(n('highlights')<3)cut(10,'Only '+n('highlights')+' highlights. Add About, Reviews/Results, Start Here.');
   else ok(n('highlights')+' highlights build trust.');
   if(s('accountType')==='Personal')cut(10,'Personal account = no insights. Switch to Creator/Business (free).');
   if(fol>0&&fing>fol)cut(8,'Following ('+fing+') is higher than followers ('+fol+') — looks like follow-for-follow.');
   metrics.followRatio=fol>0?Math.round(fing/fol*100)/100:0;break;}
 case 'openbioscore':{
   var b=s('bio');metrics.bioChars=b.length;
   if(b.length<30)cut(30,'Bio almost empty. Formula: I help [who] get [result] + proof + CTA.');
   else if(b.length<70)cut(12,'Bio is thin. Add proof (results/years) and a CTA line.');
   else ok('Bio has enough substance.');
   if(s('niche')&&b.toLowerCase().indexOf(s('niche').toLowerCase().split(' ')[0])<0)cut(15,'Your niche keyword "'+s('niche')+'" is missing from the bio — search cannot find you.');
   if(s('targetAudience')&&b.toLowerCase().indexOf(s('targetAudience').toLowerCase().split(' ')[0])<0)cut(10,'Bio does not name who you help ("'+s('targetAudience')+'").');
   if(!hasCTA(b))cut(18,'No CTA in bio. Tell visitors the next step.');
   else ok('Bio has a call to action.');
   if(!/\d/.test(b))cut(8,'No number/proof in bio (e.g. "helped 500+ students").');
   if(!s('link'))cut(10,'No link in bio.');break;}
 case 'openinstaseo':{
   var kw=s('nicheKeyword').toLowerCase(),u=s('username').toLowerCase(),dn=s('displayName').toLowerCase();
   if(kw&&u.indexOf(kw.split(' ')[0])<0)cut(15,'Keyword "'+kw+'" not in username.');
   if(kw&&dn.indexOf(kw.split(' ')[0])<0)cut(20,'Keyword not in the name field — that field is searchable, use it (e.g. "Name | '+kw+'").');
   else if(kw)ok('Keyword present in the searchable name field.');
   if(kw&&s('bio').toLowerCase().indexOf(kw.split(' ')[0])<0)cut(12,'Keyword missing from bio.');
   if(kw&&s('captionSample').toLowerCase().indexOf(kw.split(' ')[0])<0)cut(15,'Sample caption does not contain the keyword — captions are indexed.');
   else if(s('captionSample'))ok('Caption carries the keyword.');
   if(!s('altTextSample'))cut(12,'No alt text used. Custom alt text with keywords helps search and accessibility.');
   if(/[\d_.]{3,}/.test(u))cut(8,'Username hard to spell/search.');break;}
 case 'openhighlightaudit':{
   var hc=n('highlights'),names=s('highlightNames').toLowerCase();
   if(hc===0)cut(35,'Zero highlights — new visitors find no proof. Add Start Here, Results, Reviews.');
   else if(hc<3)cut(18,'Only '+hc+' highlights. Minimum trust set: About, Results, Reviews, Start Here.');
   else if(hc>8)cut(8,hc+' highlights is cluttered. Keep 4-7 strong ones.');
   else ok(hc+' highlights — good count.');
   ['about','review','result','start'].forEach(function(w){if(names&&names.indexOf(w)<0)cut(6,'Missing a "'+w+'" highlight.');});
   if(s('coversConsistent')!=='yes')cut(15,'Covers are not consistent — matching covers look professional instantly.');
   else ok('Consistent highlight covers.');break;}
 case 'openlinkinbioaudit':{
   var ctr=pct(n('linkClicks'),n('profileVisits'));metrics.clickRate=ctr;
   if(!s('link'))cut(35,'No link in bio at all.');
   if(ctr>=10)ok('Link click rate '+ctr+'% of profile visits is strong.');
   else if(ctr>=4)cut(10,'Link click rate '+ctr+'% is average. Add a reason to click in the bio line above the link.');
   else if(n('profileVisits')>0)cut(28,'Link click rate only '+ctr+'%. Your bio does not sell the click.');
   if(n('linkCount')>5)cut(12,n('linkCount')+' links = choice paralysis. Keep 1-3 links, one main goal.');
   if(s('hasLeadMagnet')!=='yes')cut(12,'No free lead magnet. A free checklist/guide converts clicks into leads.');
   else ok('Lead magnet present.');break;}
 case 'openaccounthealth':{
   var drop=pct(n('reach7d')-n('reachPrev7d'),n('reachPrev7d'));metrics.reachChangePct=drop;
   if(drop<=-40)cut(35,'Reach dropped '+Math.abs(drop)+'% week over week — check Account Status, avoid reused/watermarked content.');
   else if(drop<=-15)cut(18,'Reach down '+Math.abs(drop)+'%. Post original reels, reply fast, avoid banned hashtags.');
   else if(drop>=15)ok('Reach up '+drop+'% — momentum is with you, post more of what worked.');
   else ok('Reach is stable ('+drop+'%).');
   if(s('restrictions')==='restricted')cut(30,'Account has restrictions — fix them in Settings > Account Status first.');
   else if(s('restrictions')==='some')cut(15,'Some account-status warnings present — clear them before scaling.');
   if(n('originalContentPct')>0&&n('originalContentPct')<70)cut(18,'Only '+n('originalContentPct')+'% original content. Instagram limits aggregator/repost accounts.');
   if(n('posts7d')===0)cut(15,'No posts in 7 days — inactivity kills reach.');
   else if(n('posts7d')<3)cut(8,'Only '+n('posts7d')+' posts/week. Aim 4-7 while growing.');break;}
 case 'openreelaudit':{
   hookCheck(s('hook'));
   if(!hasCTA(s('cta')+' '+s('caption')))cut(12,'No CTA. Ask for save/share/follow in the reel and caption.');
   if(s('caption').length<40)cut(10,'Caption too short — add keyword-rich lines for search.');
   tagCheck(s('hashtags')+' '+s('caption'),0);
   if(n('durationSec')>60)cut(8,'Reel is '+n('durationSec')+'s. Under 45s usually holds retention better for growth.');
   if(!s('coverText'))cut(10,'No cover text — profile visitors cannot tell what the reel is about.');
   var er=pct(n('likes')+n('comments')+n('shares')+n('saves'),n('views'));metrics.engagementPerView=er;
   if(n('views')>0){if(er>=8)ok('Engagement per view '+er+'% — strong reel.');else if(er<3)cut(18,'Engagement per view only '+er+'%. Hook or topic missed.');}
   metrics.shareRate=pct(n('shares'),n('views'));metrics.saveRate=pct(n('saves'),n('views'));break;}
 case 'openhookscore':{
   hookCheck(s('hook'));
   if(!s('firstFrameText'))cut(15,'No text on first frame — most viewers watch muted; on-screen hook is mandatory.');
   else if(s('firstFrameText').toLowerCase()!==s('hook').toLowerCase())cut(6,'First-frame text differs from hook — match them for instant clarity.');
   if(!s('spokenFirstLine'))cut(10,'No spoken first line planned — say the hook out loud in second one.');
   if(n('durationSec')>0&&n('durationSec')<7)cut(8,'Very short reel — loop-friendly, but make sure the payoff lands.');
   metrics.hookChars=s('hook').length;break;}
 case 'opencoveraudit':{
   var ct=s('coverText');metrics.coverChars=ct.length;
   if(!ct)cut(35,'No cover text. Profile grid looks random; add 3-5 word benefit text.');
   else if(ct.split(/\s+/).length>7)cut(15,'Cover text is '+ct.split(/\s+/).length+' words — unreadable at grid size. Max 5 words.');
   else ok('Cover text is short and readable.');
   if(ct&&!/\d|how|why|secret|mistake|free/i.test(ct))cut(10,'Cover has no curiosity/number trigger.');
   if(s('faceOnCover')!=='yes')cut(12,'No face on cover — faces raise tap-through.');
   if(s('textSize')==='small')cut(18,'Small cover text disappears in the grid. Go big and bold.');
   else if(s('textSize')==='medium')cut(6,'Medium text — test bigger.');
   if(s('brandColors')!=='yes')cut(10,'Inconsistent cover colors — one brand style makes your grid recognizable.');break;}
 case 'opencaptionscore':{
   var c=s('caption');metrics.captionChars=c.length;metrics.words=c?c.split(/\s+/).length:0;
   if(c.length<40)cut(25,'Caption too short. First line = hook, then value, then CTA.');
   else if(c.length>600)cut(8,'Very long caption — fine for saves, but put the hook in line one.');
   else ok('Caption length works.');
   if(s('nicheKeyword')&&c.toLowerCase().indexOf(s('nicheKeyword').toLowerCase().split(' ')[0])<0)cut(15,'Main keyword missing from caption (search signal).');
   if(!hasCTA(c))cut(18,'No CTA in caption.');else ok('Caption has a CTA.');
   if(c.indexOf('\n')<0&&c.length>150)cut(8,'Wall of text — break into short lines.');
   tagCheck(c,n('followers'));break;}
 case 'openhashtagaudit':{
   tagCheck(s('hashtags'),n('followers'));
   var tg=tags(s('hashtags'));
   var long=tg.filter(function(x){return x.length>22;});
   if(long.length)cut(8,'Very long tags rarely searched: '+long.join(' '));
   if(s('niche')&&tg.join(' ').indexOf(s('niche').toLowerCase().split(' ')[0])<0)cut(12,'No hashtag contains your niche word "'+s('niche')+'".');
   if(s('inComment')==='yes')ok('Hashtags in first comment keeps caption clean.');break;}
 case 'openviralscore':{
   hookCheck(s('hook'));tagCheck(s('hashtags')+' '+s('caption'),n('followers'));
   if(!hasCTA(s('caption')))cut(10,'No CTA — viral reach without follow CTA wastes the moment.');
   if(s('trendAudio')!=='yes')cut(10,'No trending audio — trend audio is free distribution.');
   else ok('Trending audio used.');
   var h=n('postingHour');metrics.postingHour=h;
   if(h>=18&&h<=22)ok('Posting in prime evening window.');
   else if(h>=0&&h<=5)cut(15,'Posting at '+h+':00 — most of your audience is asleep.');
   if(n('durationSec')>60)cut(8,'Long reel lowers completion rate, the top viral signal.');
   if(n('avgViews')>0&&n('followers')>0)metrics.viewsToFollowers=pct(n('avgViews'),n('followers'));break;}
 case 'openengagementaudit':{
   var fol=n('followers'),tot=n('likes')+n('comments')+n('saves')+n('shares');
   var er=pct(tot,fol);engGrade(er);
   metrics.saveShareShare=pct(n('saves')+n('shares'),tot);
   if(tot>0&&metrics.saveShareShare<15)cut(12,'Saves+shares are only '+metrics.saveShareShare+'% of engagement — content is liked, not valued. Make checklists/tutorials.');
   if(n('comments')>0&&n('likes')/Math.max(1,n('comments'))>40)cut(8,'Comments are thin vs likes — ask a question in every caption.');
   if(n('postsAnalyzed')<5)cut(6,'Small sample — analyze at least 10 posts for a true rate.');break;}
 case 'openreachaudit':{
   var nf=pct(n('nonFollowerReach'),n('reach'));metrics.nonFollowerPct=nf;
   if(nf>=50)ok(nf+'% of reach is non-followers — discovery is working.');
   else if(nf>=30)cut(10,nf+'% non-follower reach. More reels + searchable captions push discovery.');
   else if(n('reach')>0)cut(28,'Only '+nf+'% non-follower reach — Instagram is not pushing you. Hook + originality problem.');
   metrics.visitRate=pct(n('profileVisits'),n('reach'));
   if(metrics.visitRate<2&&n('reach')>0)cut(12,'Only '+metrics.visitRate+'% of reached people visit your profile — CTA/bio weak.');
   metrics.followRate=pct(n('followsGained'),n('profileVisits'));
   if(metrics.followRate>=20)ok(metrics.followRate+'% of visitors follow — profile converts.');
   else if(n('profileVisits')>0&&metrics.followRate<8)cut(18,'Only '+metrics.followRate+'% of profile visitors follow. Fix photo, bio, pinned posts.');break;}
 case 'openaudienceaudit':{
   if(n('topCityPct')>=40)cut(12,n('topCityPct')+'% audience from one city — fine for local business, limiting for scale.');
   var young=n('age1824Pct')+n('age2534Pct');metrics.age18to34=young;
   if(young>=60)ok(young+'% audience is 18-34 — prime buying/scrolling age.');
   else if(young>0&&young<35)cut(10,'Only '+young+'% audience is 18-34 — check content matches your buyer age.');
   var ah=n('activeHour');metrics.activeHour=ah;
   if(ah>=18&&ah<=22)ok('Audience active in prime evening hours — post 30 min before peak.');
   else if(ah>=0&&ah<=5)cut(15,'Peak activity at '+ah+':00 looks like bot/timezone mismatch — verify insights.');
   if(!s('topCountry'))cut(8,'Top country unknown — check Insights > Audience.');break;}
 case 'openbesttime':{
   var lines=s('postsData').split(/\n+/).filter(Boolean),byHour={};
   lines.forEach(function(l){var p=l.split(/[,\s]+/);var hr=parseInt(p[0]),e=parseFloat(p[1]);
     if(!isNaN(hr)&&!isNaN(e)){byHour[hr]=byHour[hr]||[];byHour[hr].push(e);}});
   var rows=Object.keys(byHour).map(function(hr){var a=byHour[hr];
     return {hour:+hr,avg:Math.round(a.reduce(function(x,y){return x+y;},0)/a.length),posts:a.length};})
     .sort(function(a,b){return b.avg-a.avg;});
   metrics.byHour=rows;metrics.postsAnalyzed=lines.length;
   if(lines.length<5)cut(30,'Only '+lines.length+' posts of data — add 15+ posts for a reliable best time.');
   else if(lines.length<15)cut(12,'Decent sample; 20+ posts makes this trustworthy.');
   if(rows.length){metrics.bestHour=rows[0].hour;ok('Your best hour is '+rows[0].hour+':00 (avg engagement '+rows[0].avg+'). Post 20-30 min before it.');
     if(rows.length>1&&rows[0].avg<rows[rows.length-1].avg*1.3)cut(8,'Best and worst hours are close — timing matters less than hook quality for you.');}
   break;}
 case 'opensaveshareaudit':{
   var sr=pct(n('saves'),n('reach')),shr=pct(n('shares'),n('reach'));
   metrics.saveRate=sr;metrics.shareRate=shr;
   if(sr>=2)ok('Save rate '+sr+'% of reach — highly save-worthy.');else if(n('reach')>0)cut(20,'Save rate '+sr+'%. Add checklists, steps, templates people keep.');
   if(shr>=1)ok('Share rate '+shr+'% — people send your content to friends.');
   else if(n('reach')>0)cut(18,'Share rate '+shr+'%. Relatable/truth content gets shared; ask "send this to...".');
   if(n('likes')>0&&n('saves')/n('likes')<0.1)cut(10,'Saves are under 10% of likes — entertainment only, low authority.');break;}
 case 'opengrowthtracker':{
   var a=n('followersStart'),b=n('followersNow'),d=Math.max(1,n('days'));
   var gained=b-a,rate=pct(gained,a),perDay=Math.round(gained/d*10)/10;
   metrics.gained=gained;metrics.growthPct=rate;metrics.perDay=perDay;
   metrics.projected90=Math.round(b+perDay*90);
   if(gained<=0)cut(40,'No net growth in '+d+' days. Change one variable: hook style, niche angle, or posting volume.');
   else if(rate>=10)ok('Growth '+rate+'% in '+d+' days — excellent. At this pace: ~'+metrics.projected90+' in 90 days.');
   else if(rate>=3)cut(10,'Growth '+rate+'% — steady. One viral-format series can double it.');
   else cut(25,'Growth only '+rate+'% in '+d+' days ('+perDay+'/day).');
   if(n('postsPublished')>0)metrics.followsPerPost=Math.round(gained/n('postsPublished')*10)/10;
   var ser=s('series').split(/[,\s]+/).map(Number).filter(function(x){return !isNaN(x)&&x>0;});
   if(ser.length>=3){metrics.seriesPoints=ser.length;
     var down=0;for(var i=1;i<ser.length;i++)if(ser[i]<ser[i-1])down++;
     if(down>ser.length/3)cut(10,'Followers dropped on '+down+' of '+ser.length+' tracked days — check unfollow triggers.');}
   break;}
 case 'opencommentaudit':{
   var lines=s('comments').split(/\n+/).filter(Boolean);
   var q=lines.filter(function(l){return l.indexOf('?')>=0||/^(how|what|where|when|price|link|kaise|kya)/i.test(l.trim());});
   var pos=lines.filter(function(l){return /(great|love|awesome|thank|best|superb|amazing|helpful)/i.test(l);});
   var neg=lines.filter(function(l){return /(bad|worst|fake|scam|hate|useless|bakwas)/i.test(l);});
   metrics.sampled=lines.length;metrics.questions=q.length;metrics.positive=pos.length;metrics.negative=neg.length;
   if(q.length)cut(Math.min(20,q.length*4),q.length+' question comments in sample — each unanswered question is a lost follower/buyer.');
   if(neg.length>pos.length&&lines.length)cut(15,'Negative comments outnumber positive in sample — read them, fix the root cause.');
   else if(pos.length)ok(pos.length+' positive comments in sample.');
   var rr=pct(n('repliedCount'),n('totalComments'));metrics.replyRate=rr;
   if(n('totalComments')>0&&rr<50)cut(25,'You reply to only '+rr+'% of comments. Replies boost reach and loyalty — aim 90%+ in first hour.');
   else if(rr>=90)ok('Reply rate '+rr+'% — excellent community care.');break;}
 case 'opendmfunnelaudit':{
   var steps=[['Comment→DM sent',pct(n('dmsSent'),n('commentsTriggered'))],
     ['DM→Reply',pct(n('dmReplies'),n('dmsSent'))],
     ['Reply→Link click',pct(n('linkClicks'),n('dmReplies'))],
     ['Click→Sale',pct(n('sales'),n('linkClicks'))]];
   metrics.steps=steps.map(function(x){return {step:x[0],pct:x[1]};});
   var weakest=steps.slice().sort(function(x,y){return x[1]-y[1];})[0];
   if(weakest&&weakest[1]>0)cut(15,'Weakest step: '+weakest[0]+' at '+weakest[1]+'%. Fix this one step first.');
   if(n('commentsTriggered')>0&&pct(n('dmsSent'),n('commentsTriggered'))<80)cut(20,'Many keyword comments never got a DM — automate comment-to-DM so none are missed.');
   if(n('dmsSent')>0&&pct(n('dmReplies'),n('dmsSent'))<20)cut(15,'DM reply rate under 20% — first DM must give value before any link.');
   metrics.overallConversion=pct(n('sales'),n('commentsTriggered'));break;}
 case 'openstoryaudit':{
   var vr=pct(n('storyViews'),n('followers'));metrics.viewRate=vr;
   if(vr>=15)ok('Story view rate '+vr+'% of followers — strong daily connection.');
   else if(vr>=7)cut(12,'Story view rate '+vr+'%. Use polls/questions and a story arc, not random posts.');
   else if(n('followers')>0)cut(28,'Story view rate only '+vr+'% — stories are being skipped.');
   if(n('storiesPerDay')===0)cut(20,'No daily stories. Stories keep you top-of-mind between posts.');
   else if(n('storiesPerDay')>12)cut(8,n('storiesPerDay')+' stories/day causes tap-through fatigue.');
   if(n('replies')===0)cut(12,'Zero story replies — ask a question sticker daily.');
   metrics.stickerRate=pct(n('stickerTaps'),n('storyViews'));break;}
 case 'openctascore':{
   var cta=s('cta');
   if(!cta)cut(40,'No CTA at all. Every post needs one clear next step.');
   else{
     if(!/(follow|save|share|comment|dm|tap|click|link|join|download)/i.test(cta))cut(25,'CTA has no action verb: "'+cta+'". Start with Follow/Save/Comment/DM.');
     else ok('CTA has a clear action verb.');
     if(cta.split(/\s+/).length>12)cut(10,'CTA is long — one short command converts better.');
     if(/(please|kindly|request)/i.test(cta))cut(6,'Begging tone weakens CTA. Be direct and benefit-led.');
     if(!/(for|to get|so you|free|daily|more)/i.test(cta))cut(10,'CTA gives no reason/benefit. "Follow for daily tips" beats "Follow me".');
   }
   var ctr=pct(n('linkClicks'),n('profileVisits'));metrics.linkClickRate=ctr;
   if(n('profileVisits')>0&&ctr<3)cut(15,'Link click rate '+ctr+'% — CTA is not moving people.');break;}
 case 'openconversionaudit':{
   var v=pct(n('profileVisits'),n('reach')),f=pct(n('followsGained'),n('profileVisits')),
       l=pct(n('linkClicks'),n('profileVisits')),sl=pct(n('sales'),n('linkClicks'));
   metrics.visitRate=v;metrics.followRate=f;metrics.linkRate=l;metrics.saleRate=sl;
   if(v<2&&n('reach')>0)cut(18,'Reach→visit only '+v+'%. Content attracts views, not curiosity about you.');
   if(f>=20)ok('Visit→follow '+f+'% — profile converts well.');
   else if(n('profileVisits')>0&&f<8)cut(25,'Visit→follow only '+f+'%. Fix photo, bio promise and pinned posts.');
   if(l<3&&n('profileVisits')>0)cut(15,'Visit→link click '+l+'%. Sell the click in bio + stories.');
   if(n('linkClicks')>0&&sl===0)cut(15,'Clicks but zero sales/leads — landing page or offer problem, not Instagram.');
   metrics.reachToSale=pct(n('sales'),n('reach'));break;}
 case 'openfollowerquality':{
   var fol=n('followers'),er=pct(n('avgLikes')+n('avgComments'),fol);engGrade(er);
   metrics.followingRatio=fol>0?Math.round(n('following')/fol*100)/100:0;
   if(n('following')>fol&&fol>0)cut(15,'Following more than followers — follow-for-follow audience rarely buys.');
   if(n('inactivePct')>=40)cut(25,n('inactivePct')+'% estimated inactive/ghost followers drags every post.');
   else if(n('inactivePct')>=20)cut(12,n('inactivePct')+'% inactive followers — consider removing obvious bots slowly.');
   if(fol>10000&&er<1&&er>0)cut(20,'Big audience, tiny engagement — classic bought/ghost follower signal.');
   if(n('posts')<9)cut(10,'Under 9 posts — profile grid looks empty to new visitors.');break;}
 case 'opencontentpillar':{
   var topics=s('topics').split(/[,\n]+/).map(function(x){return x.trim();}).filter(Boolean);
   metrics.pillars=topics;
   if(!s('niche'))cut(25,'No niche defined — random content cannot compound.');
   if(topics.length<3)cut(25,'Only '+topics.length+' topic(s). You need 3-4 content pillars to never run out of ideas.');
   else if(topics.length>6)cut(10,topics.length+' topics is too scattered. Merge into 3-4 pillars.');
   else ok(topics.length+' pillars — focused but varied.');
   if(n('postsPerWeek')<3)cut(15,n('postsPerWeek')+' posts/week is slow for growth. 4-7 while building.');
   metrics.ideasPerPillar=topics.length?Math.ceil(30/topics.length):0;
   metrics.plan=topics.map(function(t,i){return {pillar:t,angles:['Mistakes beginners make in '+t,'My honest journey with '+t,'3-step starter guide: '+t,'Myth vs truth about '+t,'Before/after: '+t]};});
   break;}
 case 'opennicheaudit':{
   var comp=n('competitorFollowers'),you=n('yourFollowers');
   metrics.competitorGap=comp>0?Math.round(comp/Math.max(1,you)*10)/10:0;
   if(comp>500000)cut(20,'Top competitors average '+comp.toLocaleString()+' followers — very crowded, need a sharp sub-angle.');
   else if(comp>100000)cut(10,'Competitive niche. Win with a specific audience slice, not generic content.');
   else if(comp>0)ok('Niche is not saturated at the top — room to grow.');
   if(n('searchInterest')>0&&n('searchInterest')<30)cut(18,'Search interest '+n('searchInterest')+'/100 is low — demand may be too small.');
   else if(n('searchInterest')>=70)ok('High search interest ('+n('searchInterest')+'/100).');
   if(s('monetization')==='no')cut(22,'No monetization path — followers without income. Add product/service/affiliate angle.');
   else if(s('monetization')==='maybe')cut(8,'Monetization unclear — decide the offer before scaling content.');
   if(n('postsPerDayInNiche')>5000)cut(10,'Huge daily post volume in niche — consistency + hook quality are mandatory.');break;}
 case 'opencompetitoraudit':{
   function cmp(label,you,comp,unit){var d=comp>0?Math.round((you-comp)/comp*100):0;
     metrics[label]={you:you,competitor:comp,diffPct:d};
     if(d<=-30)cut(15,label+': you are '+Math.abs(d)+'% behind competitor ('+you+unit+' vs '+comp+unit+').');
     else if(d>=30)ok(label+': you lead by '+d+'%.');
     return d;}
   cmp('followers',n('yourFollowers'),n('compFollowers'),'');
   cmp('engagementRate',n('yourEngagementRate'),n('compEngagementRate'),'%');
   cmp('postsPerWeek',n('yourPostsPerWeek'),n('compPostsPerWeek'),'');
   cmp('avgViews',n('yourAvgViews'),n('compAvgViews'),'');
   if(n('yourEngagementRate')>n('compEngagementRate'))ok('Your engagement beats theirs — smaller but stronger audience.');break;}
 case 'opencollabaudit':{
   var lift=n('normalFollows')>0?Math.round((n('collabFollows')-n('normalFollows'))/n('normalFollows')*100):0;
   metrics.followLiftPct=lift;metrics.followsPer1kViews=n('collabViews')>0?Math.round(n('collabFollows')/n('collabViews')*1000*10)/10:0;
   if(lift>=50)ok('Collab brought '+lift+'% more follows than a normal post — do more collabs.');
   else if(lift<=0&&n('normalFollows')>0)cut(25,'Collab did no better than a normal post ('+lift+'%). Partner audience may not match yours.');
   else cut(10,'Collab lift only '+lift+'%. Choose partners with overlapping audience, bigger reach.');
   if(n('partnerFollowers')<n('yourFollowers')*0.5)cut(12,'Partner is much smaller than you — limited new reach.');
   if(n('cost')>0)metrics.costPerFollow=Math.round(n('cost')/Math.max(1,n('collabFollows'))*100)/100;break;}
 case 'openbranddealaudit':{
   var fol=n('followers'),er=n('engagementRate');
   if(fol<1000)cut(25,'Under 1k followers — most brands start outreach at 5k+. Focus growth first.');
   else if(fol<5000)cut(12,'Micro-influencer range — local/small brands are your market.');
   else ok(fol.toLocaleString()+' followers is brand-deal range.');
   if(er>0&&er<2)cut(20,'Engagement '+er+'% scares brands. They buy engagement, not follower count.');
   else if(er>=4)ok('Engagement '+er+'% is brand-attractive.');
   if(s('mediaKit')!=='yes')cut(18,'No media kit — brands cannot say yes quickly. One page: stats, audience, past work, rates.');
   if(n('pastDeals')===0)cut(8,'No past deals yet — first deal can be product/barter to build proof.');
   var base=fol*0.02*(er>=4?1.5:er>=2?1:0.6);
   metrics.estimatedRatePerPost=Math.round(base);
   metrics.rateNote='Rough estimate only (followers x engagement factor). Niche and views move real rates a lot.';
   if(n('avgViews')>fol)ok('Avg views exceed followers — strong reach, charge premium.');break;}
 case 'open30dayplan':{
   var niche=s('niche')||'your niche',ppw=Math.max(1,Math.min(7,n('postsPerWeek')||4)),goal=s('goal')||'followers';
   if(!s('niche'))cut(20,'Niche not set — plan uses generic angles. Set a niche for sharper ideas.');
   if(n('profileScore')>0&&n('profileScore')<60)cut(15,'Profile score '+n('profileScore')+'/100 — Days 1-3 of the plan fix profile before posting hard.');
   if(n('hoursPerDay')>0&&n('hoursPerDay')<0.5)cut(10,'Under 30 min/day — batch-film on weekends or growth will stall.');
   var formats=['Reel: mistake/myth hook','Reel: 3-step tutorial','Carousel: checklist','Reel: before/after or journey','Story series: poll + Q&A','Reel: trend with your niche twist','Carousel: beginner guide'];
   var plan=[];
   for(var d=1;d<=30;d++){
     var week=Math.ceil(d/7),isPost=((d-1)%7)<ppw;
     var task;
     if(d<=3)task='Profile fix day: photo, bio promise, highlights, pinned posts ('+niche+').';
     else if(isPost)task=formats[(d-1)%formats.length]+' about '+niche+'. CTA: '+(goal==='sales'?'DM keyword for link':goal==='brand deals'?'save + share to look brand-ready':'follow for daily '+niche+' tips')+'.';
     else task='Engage 30 min: reply all comments, comment on 10 niche accounts, 3 stories with a poll.';
     plan.push({day:d,week:week,type:d<=3?'setup':isPost?'post':'engage',task:task});
   }
   metrics.plan=plan;metrics.postsPlanned=plan.filter(function(x){return x.type==='post';}).length;
   ok('30-day plan generated: '+metrics.postsPlanned+' posts + daily engagement, goal = '+goal+'.');
   break;}
 default:cut(10,'Unknown audit type.');
 }
 score=Math.max(0,Math.min(100,Math.round(score)));
 var grade=score>=85?'Excellent':score>=70?'Good':score>=50?'Needs work':'Critical';
 return {score:score,grade:grade,issues:issues,strengths:good,metrics:metrics,
   ebook:{title:'Grow Your Instagram in 30 Days',url:'https://growinsta.alltoolfree.site',
     message:'Your score is '+score+'/100. Fix these issues with the full 30-day plan'}};
}

function readHist(){try{return JSON.parse(fs.readFileSync(HIST,'utf8'));}catch(e){return[];}}
function saveHist(entry){fs.mkdirSync(DATA,{recursive:true});const h=readHist();h.unshift(entry);
  fs.writeFileSync(HIST,JSON.stringify(h.slice(0,200),null,2));}
function send(res,code,obj){const b=JSON.stringify(obj);res.writeHead(code,{'Content-Type':'application/json'});res.end(b);}
async function igFetch(token,igId){
  // Official Meta Graph API — own Business/Creator account only. Token used
  // for this request only, never stored on disk or in history.
  const base='https://graph.facebook.com/v21.0/'+encodeURIComponent(igId);
  const profUrl=base+'?fields=username,name,biography,followers_count,follows_count,media_count,profile_picture_url,website&access_token='+encodeURIComponent(token);
  const pr=await fetch(profUrl);const prof=await pr.json();
  if(!pr.ok||prof.error)throw new Error('Instagram API error: '+((prof.error&&prof.error.message)||('HTTP '+pr.status)));
  let media=[];try{
    const mr=await fetch(base+'/media?fields=caption,like_count,comments_count,media_type,timestamp,permalink&limit=25&access_token='+encodeURIComponent(token));
    const mj=await mr.json();if(mr.ok&&Array.isArray(mj.data))media=mj.data;
  }catch(e){/* media is best-effort; profile already verified */}
  const likes=media.map(m=>m.like_count||0),comments=media.map(m=>m.comments_count||0);
  const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0;
  return {source:'instagram-graph-api',username:prof.username||'',displayName:prof.name||'',
    bio:prof.biography||'',followers:prof.followers_count||0,following:prof.follows_count||0,
    posts:prof.media_count||0,link:prof.website||'',hasPhoto:prof.profile_picture_url?'yes':'no',
    accountType:'Creator',likes:avg(likes),avgLikes:avg(likes),comments:avg(comments),
    avgComments:avg(comments),postsAnalyzed:media.length||10,
    captionSample:(media.find(m=>m.caption)||{}).caption||'',
    caption:(media.find(m=>m.caption)||{}).caption||'',
    mediaSample:media.slice(0,5).map(m=>({type:m.media_type,likes:m.like_count,comments:m.comments_count,permalink:m.permalink}))};
}
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/'||url.pathname==='/index.html'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    return res.end(fs.readFileSync(path.join(__dirname,'index.html'),'utf8'));}
  if(url.pathname==='/api/health')return send(res,200,{ok:true,tool:TOOL.name,slug:TOOL.slug,
    apiConfigured:!!(process.env.IG_ACCESS_TOKEN&&process.env.IG_USER_ID)});
  if(url.pathname==='/api/history'&&req.method==='GET')return send(res,200,{history:readHist()});
  if(url.pathname==='/api/check'&&req.method==='POST'){
    let body='';req.on('data',c=>{body+=c;if(body.length>1e6)req.destroy();});
    req.on('end',async()=>{
      let payload;try{payload=JSON.parse(body||'{}');}catch(e){return send(res,400,{error:'Invalid JSON'});}
      const inputs=Object.assign({},payload.inputs||{});
      const token=payload.igToken||process.env.IG_ACCESS_TOKEN||'';
      const igId=payload.igUserId||process.env.IG_USER_ID||'';
      let apiData=null;
      if(token||igId){
        if(!token||!igId)return send(res,400,{error:'Both IG access token and IG user ID are required for API mode.'});
        try{apiData=await igFetch(token,igId);}
        catch(e){return send(res,502,{error:String(e.message||e),
          note:'API mode failed honestly — no fake data was generated. Check the token (own Business/Creator account, not expired) or use manual mode.'});}
        Object.keys(apiData).forEach(k=>{if(inputs[k]===undefined||inputs[k]==='')inputs[k]=apiData[k];});
      }
      const result=audit(TOOL.slug,inputs);
      const entry={at:new Date().toISOString(),mode:apiData?'api':'manual',
        inputs:inputs,score:result.score,grade:result.grade,issues:result.issues};
      saveHist(entry); // token is never in inputs/entry
      return send(res,200,{tool:TOOL.name,mode:entry.mode,apiData:apiData,result:result});
    });return;}
  res.writeHead(404,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Not found'}));
});
server.listen(PORT,()=>console.log(TOOL.name+' running at http://localhost:'+PORT));

import osmium, json, math, re, time, unicodedata
D='../data/'
CIT=[('ZH','Zürich',8.54,47.37,1700,'big'),('GE','Genf',6.14,46.20,1600,'big'),('BS','Basel',7.59,47.56,1600,'big'),('BE','Bern',7.45,46.95,1600,'big'),('LS','Lausanne',6.63,46.52,1500,'big'),('LU','Luzern',8.31,47.05,1600,'big'),
('SG','St. Gallen',9.38,47.42,1200,'town'),('LG','Lugano',8.95,46.00,1200,'town'),('CH','Chur',9.53,46.85,1100,'town'),('SI','Sion',7.36,46.23,1100,'town'),('IN','Interlaken',7.86,46.69,1200,'town'),('NE','Neuenburg',6.93,46.99,1100,'town'),
('WI','Winterthur',8.73,47.50,1200,'town'),('ZE','Zermatt',7.75,46.02,900,'alp'),('DA','Davos',9.83,46.80,900,'alp'),('BZ','Bellinzona',9.02,46.19,1000,'town'),('SH','Schaffhausen',8.63,47.70,1000,'town'),('FR','Freiburg',7.16,46.80,1100,'town'),
('SM','St. Moritz',9.84,46.50,900,'alp'),('AN','Andermatt',8.59,46.63,700,'alp'),('BR','Brig',7.99,46.32,900,'town'),('LO','Locarno',8.80,46.17,1000,'town'),('BI','Biel',7.25,47.14,2000,'town'),('NI','Nidau',7.241,47.125,700,'village'),('PO','Port',7.254,47.115,800,'village'),('TH','Thun',7.63,46.76,1200,'town'),
('OL','Olten',7.90,47.35,1000,'town'),('MO','Montreux',6.91,46.43,1000,'town'),('MA','Martigny',7.07,46.10,900,'town'),('LY','Lyssach',7.582,47.065,900,'village'),
('AA','Aarau',8.04444,47.39271,1200,'town'),('AP','Appenzell',9.40993,47.32995,800,'town'),('HE','Herisau',9.27876,47.38555,1000,'town'),('LI','Liestal',7.73478,47.48397,1000,'town'),('GL','Glarus',9.0674,47.04221,900,'town'),('DE','Delémont',7.35444,47.36159,1000,'town'),('ST','Stans',8.3661,46.95706,800,'town'),('SA','Sarnen',8.24615,46.89567,800,'town'),('SO','Solothurn',7.5384,47.20814,1200,'town'),('SZ','Schwyz',8.65356,47.02118,900,'town'),('FF','Frauenfeld',8.89633,47.55619,1100,'town'),('AL','Altdorf',8.64139,46.88207,900,'town'),('ZG','Zug',8.51737,47.16799,1300,'town'),
('TR','Trogen',9.4651,47.408,600,'village'),('PR','Porrentruy',7.0761,47.4171,900,'town'),('CF','La Chaux-de-Fonds',6.8326,47.1031,1300,'town'),('LL','Le Locle',6.7455,47.0556,800,'town'),('BU','Buochs',8.4206,46.974,700,'village'),('AR','Arlesheim',7.6208,47.4921,700,'village'),('NF','Näfels',9.063,47.0998,700,'village'),('BG','Brugg',8.2086,47.4825,800,'town'),('BA','Baden',8.3087,47.4737,1000,'town'),('RI','Riehen',7.648,47.5817,1000,'town'),('RF','Rheinfelden',7.7923,47.5544,800,'town'),('LA','Laufen',7.502,47.4224,700,'town'),('SU','Saint-Ursanne',7.1539,47.3646,500,'village'),('MU','Murten',7.1164,46.9289,700,'town'),('ES','Estavayer-le-Lac',6.8477,46.8496,700,'town'),('RO','Romont',6.9155,46.692,700,'town'),('GY','Gruyères',7.0816,46.5837,600,'village'),('EI','Einsiedeln',8.75,47.1286,900,'town'),('RA','Rapperswil',8.8164,47.2267,900,'town'),('BF','Burgdorf',7.6237,47.0571,1000,'town'),('EN','Engelberg',8.4044,46.8223,900,'alp'),('SX','Sachseln',8.2399,46.8676,600,'village'),('HW','Hergiswil',8.311,46.9842,600,'village'),('VE','Chillon',6.927,46.416,500,'village'),('WL','Wil',9.0415,47.4653,900,'town')]
rank={'city':0,'town':1,'village':2}
nodes=[]
t=time.time()
for o in osmium.FileProcessor(D+'ch.osm.pbf', osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('place')):
    p=o.tags.get('place')
    if p in rank and o.tags.get('name'): nodes.append((p,o.tags['name'],o.lon,o.lat,o.tags.get('population')))
print('place nodes',len(nodes),time.time()-t)
out=[]
for key,name,lon,lat,r,kind in CIT:
    best=None
    for p,n,lo,la,pop in nodes:
        d=math.hypot((lo-lon)*76,(la-lat)*111)
        if d<4:
            s=(rank[p],d)
            if best is None or s<best[0]: best=(s,n,lo,la)
    print(key,name,'->',best)
    out.append(dict(id=key,name=name,lon=round(best[2],5),lat=round(best[3],5),r=r,kind=kind,lu=0))
def slug(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','',s)
seen={'luzern'}
towns={'Sursee','Willisau','Hochdorf','Emmen','Kriens','Horw','Ebikon'}
for o in osmium.FileProcessor(D+'lu.osm.pbf', osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('place')):
    p=o.tags.get('place'); n=o.tags.get('name')
    if p in rank and n:
        s=slug(n)
        if s in seen: continue
        seen.add(s)
        nm=re.sub(r' LU$','',n)
        big = n in towns
        out.append(dict(id='l_'+s[:14],name=nm,lon=round(o.lon,5),lat=round(o.lat,5),r=900 if big else 600,kind='town' if big else 'village',lu=1))
ids=[p['id'] for p in out]; assert len(ids)==len(set(ids)), [i for i in ids if ids.count(i)>1]
json.dump(out,open('places.json','w'),ensure_ascii=False)
print(len(out),'places')

import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash,createDecipheriv } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { sm3,protocolVectors as v,v5Vectors as v5,ttEncrypt,createDeviceProfile,registrationPlaintext,buildRegisterRequest,registeredDevice,signedSearch,signedSeriesDetail,signedVideoModel,signRequest } from '../src/vendor/protocol.mjs';
const now=1700000000123;
const entropy={nowSecs:1700000000,gorgonRandom:0x1234,heliosRandom:2028160147,messageRandom:1273073252,random:2378451149,packedRandom:2253366658,envLaunch:103,envPID:11691};
const profile=createDeviceProfile({randomBytes:n=>Buffer.alloc(n,7)});
const device=registeredDevice({device_id_str:'7100000000000011',install_id_str:'7100000000000012'},profile,{cookie:'install_id=7100000000000012; guest=one'});

test('portable SM3 standard vectors and block boundaries',()=>{
 assert.equal(sm3('abc').toString('hex'),'66c7f0f462eeedd9d1f2d46bdc10e4e24167c4875cf2f7a2297da02b8f4ba8e0');
 assert.equal(sm3('abcd'.repeat(16)).toString('hex'),'debe9ff92275b8a138604889c18e5a4d6fdb70e5387e5765293dcba39c0c5732');
 for(const n of [0,1,55,56,63,64,65,127,128,1024]) {
  const b=Buffer.alloc(n,0xa1); assert.equal(sm3(b).toString('hex'),createHash('sm3').update(b).digest('hex'));
 }
});
test('upstream fixed synthetic Gorgon Helios keyHash and Medusa vectors',()=>{
 const query='iid=7100000000000012&device_id=7100000000000011&ac=wifi&channel=update_64&aid=8662&app_name=novelread&version_code=71332&version_name=7.1.3.32&device_platform=android&os=android&ssmix=a&device_type=25053RT47C&device_brand=Redmi&language=zh&os_api=36&os_version=16&manifest_version_code=71332&resolution=1280*2772&dpi=520&update_version_code=71332&host_abi=arm64-v8a&dragon_device_type=phone&pv_player=71332&compliance_status=0&need_personal_recommend=1&player_so_load=1&is_android_pad_screen=0&ts=1700000000&_rticket=1700000000123';
 assert.equal(v.xGorgon(query,Buffer.from('{"a":1}'),1700000000,0x1234),'84043412400154ed198c3230d5ff1364e71df6105a46126993c0');
 assert.equal(v.helios(1700000000,2028160147),'k0TjeBWFFnRXfkeKlh3Hmx1jLjrfhgCasqsF4XvB1+0eB1Mw');
 const [hash,seed]=v.keyHash(Buffer.from('8ebdfa3806ecc5cee79423e6029ed82540bc2218bb7eaef71cb691f7aa8aa2f5','hex'),2378451149);
 assert.equal(hash.toString('hex'),'1b35023431b99a949ab7b70fc50a30216076492a6229d102a7a33fa3a1104170');
 assert.equal(seed.toString('hex'),'b0dff9ff');
 assert.equal(v.xmxor(Buffer.from('0123456789abcdefghij'),hash).toString('hex'),'5c69c37694106e8cbdb2e074619a1dda6c5a5a65');
 const actual=v.buildMedusa('https://api5-normal-sinfonlineb.fqnovel.com/x/v1?aid=8662&device_id=7100000000000011&ts=1700000000',Buffer.from('{"a":1}'),1700000000,'7100000000000011','7.1.3.32',entropy);
 assert.equal(actual,'A/FTZfcZDJ/XJo9e1tubFVc+Mn3NSAABthXCoU+OAdYPONbwm9+RyUZ1cbOs05Yl1aeIPCOGtW+GK2b4gMoFqK69oa1CtJNpHvFQ90KOznW75N3Iac3SIC2SIL/AEUa1LqRKHJc0OVAOzCUSF1PpwjNvKQMxteguS4MtQqRWQiRv25xZVCxPuR4K155Yu2XGsfoblNT6sUx3M9mDqh8WhMpoRbPjSwAij42sVoYMhYUMcyYL73j0agwgsSu/bMNgpLXppp9Hd7KwpiRPFCyDMGP892DPSagFV+ndwVa0M9GGxB3ksAgAUUr91XV5uEUA6/MJpv7AUUEpFfk101bKFHLmflVjL4B9K4OEos6OgkIx2gloIAOULcEBroYDODhlyRqqKT7TX53G09xaFF/YpqtuOC6ZkfG6MOBtYCrCeqgLtoubTaE/xh0VOVRVS/mQWvXYhS00Tqcb/ywQaQzDm1eBAxc1SgDLnzwzLAPLrmDI4rDLqaAWcL6yhsqXydzBShsdZOwreQE9pHzhm3Kaw1ZdV/FLHMqIKnuGoGOOAv19acvxPext43+ckznl5fV5pIj1txHIxcgg8/fQMx0xYM9ubLBnL3lZr+x7226u1kUngjM/IFDSCsVcs3QRzyjAGo+2SWLa8Sicyiq1QsQB5Xw0KWMNlA7lA8dRmxrs2ANytt9GeELT6TZqAWwwoCRbae6aXm+j2qgybmCrmffHBE3gZWgQ8pTjpWWRedesWrwwfioLmyWqRmZRl9TgaWiJpFQZwLFz9WnDhbk8/rFeQjtPH+/my02pcdEXl2Onwwg7/iS5nhWwmKn/k378VIdufE0rFeIAKs9npH8SwAuxaT0GEiWv0AZuXppB6clslZlunKcJHHZK2g/UtbSWEodVLcYPhnFt7cZe46GeFxdSUxNb26BpkjTtwLQGqVFFlFqGb5ijjxz6BVEBpXbZVpLW0+OKFDlfKj166UTiQdk4GfWp28mwvGYFiVqlBOew//nfsP/4n8SN');
 });
function unwrap(body) {
 assert.equal(body.subarray(0,6).toString('hex'),'746305100000');
 const sha=x=>createHash('sha512').update(x).digest();
 const c=Buffer.from('4dd4c2e6b83162090e52b3c7a6733ba41cb2462b829ab58a196b39db57177524f49baf7f08e8d68d26a72e37c1a95a2f1f05a51892aef2949732b62a38aadd58','hex');
 const key=sha(Buffer.concat([sha(body.subarray(6,38)),c]));
 const aes=createDecipheriv('aes-128-cbc',key.subarray(0,16),key.subarray(16,32));
 const plain=Buffer.concat([aes.update(body.subarray(38)),aes.final()]);
 assert.deepEqual(plain.subarray(0,64),sha(plain.subarray(64))); return plain.subarray(64);
}
test('TTEncrypt roundtrip covers digest padding and registration gzip',()=>{
 for(const n of [0,1,15,16,17,1024]) { const b=Buffer.alloc(n,42); assert.deepEqual(unwrap(ttEncrypt(b)),b); }
 const r=buildRegisterRequest(profile,{now});
 assert.equal(r.method,'POST'); assert.match(r.url,/log5-applog-lq\.fqnovel\.com\/service\/2\/device_register\//);
 assert.equal(r.headers['X-SS-STUB'],createHash('md5').update(r.body).digest('hex').toUpperCase());
 const gz=unwrap(r.body); assert.equal(gz.readUInt32LE(4),1700000000); assert.equal(gz[9],255);
 const json=JSON.parse(gunzipSync(gz));
 assert.equal(json.magic_tag,'ss_app_log'); assert.equal(json.header.version_code,73932);
 assert.equal(json.header.device_id,'0'); assert.equal(json.header.oaid.time,String(now-200));
 assert.deepEqual(gunzipSync(gz),registrationPlaintext(profile,{now}));
 assert.equal(json.header.device_model,profile.device.model);
});
test('registered identity rejects zero missing rounded and unsafe cookie data',()=>{
 for(const json of [{},{device_id_str:'0',install_id_str:'1'},{device_id_str:7100000000000011,install_id_str:'1'}]) assert.throws(()=>registeredDevice(json,profile));
 assert.throws(()=>registeredDevice({device_id_str:'1',install_id_str:'2'},profile,{cookie:'a=b\r\nx:y'}));
 assert.throws(()=>signedSearch(profile,{keyword:'a'}));
 assert.equal('device_token' in registeredDevice({device_id_str:'1',install_id_str:'2',device_token:'never-copy'},profile),false);
});
test('ordered signed search current app fingerprint and POST body integrity',()=>{
 const r=signedSearch(device,{keyword:'中文 x!*',count:20,offset:40,now,entropy});
 const url=new URL(r.url); assert.equal(url.hostname,'api5-normal-sinfonlinea.fqnovel.com');
 assert.equal(url.searchParams.get('version_name'),'7.3.9.32'); assert.equal(url.searchParams.get('query'),'中文 x!*');
 assert.equal(url.searchParams.get('offset'),'40'); assert.equal(url.searchParams.get('tab_type'),'11');
 assert.equal(r.headers.Cookie,device.cookie); assert.match(r.headers['User-Agent'],/23127PN0CC/);
 assert.equal(r.headers['x-gorgon'].slice(8,12),'0000');
 assert.ok(!('Authorization' in r.headers)); assert.ok(!('x-ss-stub' in r.headers));
 const detailReq=signedSeriesDetail(device,{seriesId:'7697459724635098174',now,entropy});
 assert.equal(detailReq.method,'POST');
 assert.equal(new URL(detailReq.url).pathname,'/novel/player/video_detail/v1/');
 assert.equal(detailReq.headers['x-gorgon'].slice(8,12),'0000');
 assert.equal(detailReq.headers['x-ss-stub'],createHash('md5').update(detailReq.body).digest('hex').toUpperCase());
 assert.equal(JSON.parse(detailReq.body.toString('utf8')).series_id,'7697459724635098174');
 const play=signedVideoModel(device,{itemId:'123',now,entropy});
 assert.equal(play.method,'POST');
 assert.equal(new URL(play.url).pathname,'/novel/player/multi_video_model/player/v1');
 assert.equal(play.headers['x-ss-stub'],createHash('md5').update(play.body).digest('hex').toUpperCase());
 assert.equal(play.headers['Content-Encoding'],'gzip');
 assert.equal(play.headers.Cookie,device.cookie);
 assert.match(play.headers['User-Agent'],/74332.*23127PN0CC/);
 const query=new URL(play.url).searchParams;
 assert.equal(query.get('version_name'),'7.4.3.32');
 assert.equal(query.get('device_type'),device.device.model);
 assert.equal(query.get('device_brand'),device.device.brand);
 assert.equal(query.has('ts'),false);
 assert.equal(query.get('cdid'),device.cdid);
 assert.ok(new URL(play.url).search.startsWith('?device_platform=android&os=android&ssmix=a&_rticket='));
 assert.ok(Buffer.from(play.headers['x-medusa'],'base64').length>100);
 assert.ok(Buffer.from(play.headers['x-helios'],'base64').length>20);
 const altPlay=signedVideoModel(device,{itemId:'124',now,entropy,batch:true});
 assert.equal(altPlay.method,'GET');
 assert.equal(new URL(altPlay.url).pathname,'/reading/bookapi/video_tab/multi_video_model/v1/');
 assert.ok(!('x-ss-stub' in altPlay.headers));
 assert.equal(new URL(altPlay.url).searchParams.get('video_id'),'124');
 assert.equal(new URL(altPlay.url).searchParams.get('device_type'),device.device.model);
});

test('32 cross-language Go vectors cover current signature branches and all AES words',()=>{
 const vectors=[{"gorgon":"840434124001fd41b2abc0ff484d1364e71df6105a4612699355","helios":"k0TjeBWFFnRXfkeKlh3Hmx1jLjrfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"a8841377d914a562edb9c6587ef5cacc8911a5ad79946e7c06e4e8ab3fffa307","now":1700000000123,"query":"aid=8662&device_id=7100000000000011&ts=1700000000&_rticket=1700000000123"},{"gorgon":"8404341240015d87cfa2f1c19b981364e71df6105a4612691358","helios":"k0TjeGMzmFyaa1tBC6dCWdXy0TLfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"2f90f8c7043660721d10f302d1b855f27735fb33a6276a9a61e5b6be40b36797","now":1700000001123,"query":"aid=8662&device_id=7100000000000011&ts=1700000001&_rticket=1700000001123"},{"gorgon":"84043412400109221a81c512a28d1364e71df6105a461269d37e","helios":"k0TjeMRDPrCbdoMhKCl2OR1gFIjfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"115cae5f4d9cdd18cba8ff837b3d92cd9dfe71b4e7f077598612363ee6b6939e","now":1700000002123,"query":"aid=8662&device_id=7100000000000011&ts=1700000002&_rticket=1700000002124"},{"gorgon":"8404341240011233f7f164c5d81e1364e71df6105a46126953ae","helios":"k0TjeOaaXMzJvwJLCGhh7STcHRnfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"b2aa1686e66f59c0a86ce17dcf4b346d2f869e3f8814089af7a1c4312190f975","now":1700000003123,"query":"aid=8662&device_id=7100000000000011&ts=1700000003&_rticket=1700000003123"},{"gorgon":"840434124001f661906ff60cec6c1364e71df6105a461269b387","helios":"k0TjeGopZawizzJhCTQva5+Zi4bfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"def3743089506f3ba01f5071231d71eb8501bc2b048a6c09fff1bcfc6c847d44","now":1700000004123,"query":"aid=8662&device_id=7100000000000011&ts=1700000004&_rticket=1700000004123"},{"gorgon":"840434124001506147c9cf1f36971364e71df6105a46126933ea","helios":"k0TjeOwARGUHAnxGAUe2dMIJslrfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"a431e8517697082ca4453b0263169c159d15349b99fa3b06d76cfaa79a0f4b00","now":1700000005123,"query":"aid=8662&device_id=7100000000000011&ts=1700000005&_rticket=1700000005123"},{"gorgon":"840434124001a4e214e92bf2bc7b1364e71df6105a461269f3c9","helios":"k0TjeOjO1HSxHydn2Mzw2kIsxrLfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"e1fe9f8165756a2400285dac102f6786584c3bd21b2202f633fdb03ad6afffab","now":1700000006123,"query":"aid=8662&device_id=7100000000000011&ts=1700000006&_rticket=1700000006127"},{"gorgon":"840434124001305b1769f6613f6a1364e71df6105a46126973e8","helios":"k0TjeCM6VDFxgOaZYuv11wwXoEDfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"19619ccfc18fa6fef7c90e98df1cffa39876aa8f2aae0a136a7caddf8d848799","now":1700000007123,"query":"aid=8662&device_id=7100000000000011&ts=1700000007&_rticket=1700000007124"},{"gorgon":"8404341240013762e5c333aa30b61364e71df6105a4612698307","helios":"k0TjeFGYfsa7L0oeO4aNLTc6B0LfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"427ac282e0d626dfe836b661fe8d3567223ea621522ba20c8561794eebb2ed5e","now":1700000008123,"query":"aid=8662&device_id=7100000000000011&ts=1700000008&_rticket=1700000008123"},{"gorgon":"840434124001790e58f460d5e54d1364e71df6105a461269037d","helios":"k0TjeGm7Ww7pxxjgw3X1rMeSXSXfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"65198f77b0481f7a157933c800855b4a19e5357f32dad321026342cee9175c00","now":1700000009123,"query":"aid=8662&device_id=7100000000000011&ts=1700000009&_rticket=1700000009123"},{"gorgon":"840434124001c704894cb59514f61364e71df6105a461269c30c","helios":"k0TjeIwNoDA0Gv/zHQlJDkttLJbfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"b809c65ade1d8eeb0b6ecf5f06d69cbdfcfd9295a0d2e1d5a8466fc426a4166b","now":1700000010123,"query":"aid=8662&device_id=7100000000000011&ts=1700000010&_rticket=1700000010125"},{"gorgon":"8404341240016a0980355b9b83d21364e71df6105a46126943b1","helios":"k0TjeIOiuKwCAJ7mF5zZMdTYsG7fhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"e2bce60cfeecc8c92207fc16984cc79f647864d71d41c10ed907cae1cb3aa6fd","now":1700000011123,"query":"aid=8662&device_id=7100000000000011&ts=1700000011&_rticket=1700000011123"},{"gorgon":"8404341240013a0a638f5f8f9ca81364e71df6105a461269a3b5","helios":"k0TjeJOPa9GSOtqTiaYTZ2EC+P3fhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"7eee05bb4a9d2fb30bd39d435999fefce0b96815302832c45eec659d875f7c98","now":1700000012123,"query":"aid=8662&device_id=7100000000000011&ts=1700000012&_rticket=1700000012123"},{"gorgon":"84043412400183330f15ae32d5f81364e71df6105a4612692320","helios":"k0TjeNZHjHjdX+Vv3fCJK4478ODfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"d0debeb1ae79a970e0e3096b214edd87d91c6d43fe5ce8a175e8bcc9b7102d9f","now":1700000013123,"query":"aid=8662&device_id=7100000000000011&ts=1700000013&_rticket=1700000013124"},{"gorgon":"84043412400157329ac10f06b6161364e71df6105a461269e307","helios":"k0TjeNreDvKidlK1iAs0B8KkDY7fhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"848b78bd750ae0003f9093982f77941e8828d2aa0a07b7c3010df1d79580e446","now":1700000014123,"query":"aid=8662&device_id=7100000000000011&ts=1700000014&_rticket=1700000014123"},{"gorgon":"840434124001b53f48456256d5671364e71df6105a4612696348","helios":"k0TjeLjDDGYdsAth6PEwSPAN7SnfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"6c475aa19386733120bdaa525dbaf8353a56d1bd4707b72a235b934f677eb92d","now":1700000015123,"query":"aid=8662&device_id=7100000000000011&ts=1700000015&_rticket=1700000015123"},{"gorgon":"840434124001d162c54132c1997a1364e71df6105a4612699be1","helios":"k0TjeFIcWLlnmjc5Evw0ZDqw3mDfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"2dde931901ae07a39429863ca262494be83c57aa9111878219ebd4b580440120","now":1700000016123,"query":"aid=8662&device_id=7100000000000011&ts=1700000016&_rticket=1700000016123"},{"gorgon":"8404341240015db064552b13893c1364e71df6105a4612691bd8","helios":"k0TjeF1CDlfv15/Umw9TR8Mpd5vfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"0fecca20f5f99bb0c46c8d00229b8d25e3c8988656ffd738ca5a717625b4874a","now":1700000017123,"query":"aid=8662&device_id=7100000000000011&ts=1700000017&_rticket=1700000017123"},{"gorgon":"8404341240010c52664c7869adc91364e71df6105a461269db5e","helios":"k0TjeKF2qs6zzznwRXUdzXMMuwLfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"f865f1d616e5c71fba2c6d5c37e81a14584da75e43919c2bc8ae614008c63f3b","now":1700000018123,"query":"aid=8662&device_id=7100000000000011&ts=1700000018&_rticket=1700000018123"},{"gorgon":"840434124001beb33cd24b0d48e81364e71df6105a4612695b1b","helios":"k0TjeM37bSQ11ugTjFPVPg2ZqM/fhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"2444d5c7b28929547bc7ec294fcab66151b850d8b490a212e74ecb3aa085385f","now":1700000019123,"query":"aid=8662&device_id=7100000000000011&ts=1700000019&_rticket=1700000019123"},{"gorgon":"84043412400130e02ebfd8e3e7851364e71df6105a461269bb64","helios":"k0TjeDUVrMo4OXyA3ANEHmbV/v/fhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"a4440f4f3a0d46132c143a9db5a767be1fa89ca7260d2ffc21f523a199198922","now":1700000020123,"query":"aid=8662&device_id=7100000000000011&ts=1700000020&_rticket=1700000020123"},{"gorgon":"840434124001128c5bb57f8850a71364e71df6105a4612693b28","helios":"k0TjeOGfefXeE6tFi5pduQSq7KLfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"c0b52a6be88aa6d7a44cfa66453d6108216521583d4ea6745e3ae5eb6cc8441c","now":1700000021123,"query":"aid=8662&device_id=7100000000000011&ts=1700000021&_rticket=1700000021123"},{"gorgon":"840434124001d9453817f83581961364e71df6105a461269fbf7","helios":"k0TjeIDu/LhmXaQoHDiGyBYXPKjfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"7c284f19e63714075d5ee2e9d446427657cd6e8f5440c070ad48c0c68bb96159","now":1700000022123,"query":"aid=8662&device_id=7100000000000011&ts=1700000022&_rticket=1700000022123"},{"gorgon":"840434124001314174a77252b38c1364e71df6105a4612697be8","helios":"k0TjeIzvbsTII05jbpc8vn0BpcjfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"e3c4cf52655154822085385c142b66f00dcf402404ecbdfe16d239659b36c597","now":1700000023123,"query":"aid=8662&device_id=7100000000000011&ts=1700000023&_rticket=1700000023123"},{"gorgon":"8404341240012f98936c100689b21364e71df6105a4612698b9f","helios":"k0TjeB8tDmqHajQRzeIZnR4AozffhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"1113e7d988dc361156e3aa38cca4c819867e629c8d8fc5a2086f5bd376dd7cca","now":1700000024123,"query":"aid=8662&device_id=7100000000000011&ts=1700000024&_rticket=1700000024124"},{"gorgon":"840434124001dbe07ed5e3ecfdd81364e71df6105a4612690bb8","helios":"k0TjeMR7CePdWOhriFdLW/mxkLjfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"3ce22d4e8fdfe794009588b6c341a165ccd45bae7b9c94240a9ded04b80fa7cc","now":1700000025123,"query":"aid=8662&device_id=7100000000000011&ts=1700000025&_rticket=1700000025123"},{"gorgon":"840434124001fb50811d44c0fb071364e71df6105a461269cbb0","helios":"k0TjeIAl/sF9sWvr6y1VTTXjgL/fhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"79f37518d59002de3f85e905b988a3a729a8b0ea3e8ad53a60953859612dcb71","now":1700000026123,"query":"aid=8662&device_id=7100000000000011&ts=1700000026&_rticket=1700000026124"},{"gorgon":"8404341240014aff06f5378463911364e71df6105a4612694b35","helios":"k0TjeEDgGk5WjswrknyfLtw+E9LfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"69cacdaa9c107df0c5c02f3a91c432925d14e3607c2f6dae0a7f6942cac75667","now":1700000027123,"query":"aid=8662&device_id=7100000000000011&ts=1700000027&_rticket=1700000027123"},{"gorgon":"840434124001a41c7be12eb1fe0f1364e71df6105a461269ab4c","helios":"k0TjeFeRmPRmtKD3n4OEixfWkg7fhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"851c410802a50d13b33f8eca04ee202d90b641ee47c7fc3171ee808434a1c2c5","now":1700000028123,"query":"aid=8662&device_id=7100000000000011&ts=1700000028&_rticket=1700000028123"},{"gorgon":"84043412400182f95e76d5695bb31364e71df6105a4612692b20","helios":"k0TjeGsC7FhSnZ1cRBycSglnQmLfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"9a819e09792e2def890fa7e436b1ce21b34008540acb665d4982f064f97d7725","now":1700000029123,"query":"aid=8662&device_id=7100000000000011&ts=1700000029&_rticket=1700000029124"},{"gorgon":"8404341240018598296df0917ef31364e71df6105a461269ebcc","helios":"k0TjePQ/78nfgZDpCeWy5ruKKLzfhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"ae85beab2edd399fc6492d2167a255af58c5f2ce4e34fd302bcb2deb3396862d","now":1700000030123,"query":"aid=8662&device_id=7100000000000011&ts=1700000030&_rticket=1700000030123"},{"gorgon":"840434124001e5de9ae234bc15ab1364e71df6105a4612696bc2","helios":"k0TjeGiFzXXoh00oQjRwPeaBTK3fhgCasqsF4XvB1+0eB1Mw","medusaSHA256":"63e3195f0610f3d4cfd330b1b701b332c1c976e9b25d8b2953001bc914f7457d","now":1700000031123,"query":"aid=8662&device_id=7100000000000011&ts=1700000031&_rticket=1700000031123"}];
 vectors.forEach((expected,i)=>{
  const actual=v.signLegacyV3Request('/novel/player/video_model/v1/',[['aid','8662'],['device_id','7100000000000011']],{now:expected.now,deviceId:'7100000000000011',body:Buffer.from(JSON.stringify({video_id:String(i)})),entropy});
  assert.equal(actual.query,expected.query);
  assert.equal(actual.headers['x-gorgon'],expected.gorgon);
  assert.equal(actual.headers['x-helios'],expected.helios);
  assert.equal(createHash('sha256').update(actual.headers['x-medusa']).digest('hex'),expected.medusaSHA256);
 });
});

test('v04.10.03 SDK golden vectors (f13_v5, headers_v5, medusa_v5) and real-device status 369',()=>{
 const f13Vectors=[
  ['7726ede5e1d4a6f0496bd9ee9c9bc78fb73a954ac3cd17d7869ea2ee647b7b631a37f77bcab869ebbb9a215327aaaf4e94fb3e70',5,'a98bb813909f9e77891bc9b729d71f5749cf3c53'],
  ['1dc64f38bc40021e2a2b4e3c61219cec99ce8eb555186598dbc7dc83407411f652fc0cb8a25bba5a3ffc6065675dd244b8709a70',5,'1533220459c0e87ba6f45d54b64d34590af433d5'],
  ['2f93e6a829558cb92d9bf1114ee7e87d0d6942e1ec3bb789a7a2b5bc1eb87b28bf139057eaa4b162aed4016e99d44b1c006f4a67',12,'ea52b57a285f77fe0d88832dd05431040149a450'],
  ['113ead29810a18a113bd29d54667825fb0c4a318e18087cc03e1d33ffc580b27350f565551e00b0046260b46ab7433f3f0e8ed6d',12,'1b06ab72a39593f2927cbef97701cae7c060bdba'],
 ];
 for(const [inHex,variant,wantHex] of f13Vectors){
  const raw=Buffer.from(inHex,'hex'), want=Buffer.from(wantHex,'hex');
  const head=variant===5
   ? v5.f13V5HeadMD5(raw.subarray(0,32),raw.subarray(32,48),raw.readUInt32LE(48))
   : v5.f13V5HeadSHA(raw.subarray(0,32),raw.subarray(32,48),raw.readUInt32LE(48));
  assert.deepEqual(head,want.subarray(0,16));
  assert.deepEqual(v5.f13V5Tail(head),want.subarray(16));
 }

 const q1='query=abc&aid=8662&device_id=1234567890123456&iid=1234567890123457&version_code=74332&version_name=7.4.3.32&ts=1763460000&_rticket=1763460000138';
 assert.equal(v5.xGorgonFlags(q1,null,false,1763460000,0x4e40,v5.MEDUSA_EMULATOR_FLAGS),'8404404e0800f6030cd5f47e8608297fb2ddb2c48bc2b0975826');
 assert.equal(v5.heliosV5(1763460000,Buffer.from('1XzNUi2r8kKRJQp9+56mJPL82zIHMvzd1XnT6Xd8B/srJo8r','base64').readUInt32LE(0)),'1XzNUi2r8kKRJQp9+56mJPL82zIHMvzd1XnT6Xd8B/srJo8r');

 const qPlay='aid=8662&device_id=1234567890123456&iid=1234567890123457&version_name=7.4.3.32&device_platform=android&_rticket=1763460003125';
 const bPlay=Buffer.from('7b2264725f7363656e65223a22706c61796572222c226d697865645f766964656f5f69645f6d6170223a7b2231303034223a5b2237343231303532363138383439363637225d7d7d','hex');
 assert.equal(v5.xGorgonFlags(qPlay,bPlay,true,1763460003,0x4e00,v5.MEDUSA_EMULATOR_FLAGS),'8404004e08009f78398e2a722d543b923da09c55ea625693b079');
 const medusaEnv={PID:4321,PPID:1234,LaunchMillis:1763460003000,Clock18:766353820,Clock19:16,Clock20:-1072050540,Channel:'xiaomi_8662_64',UnH:2398682137,Fkd:3565659216,Pd:77815692,Sts:27,Lp:'2|520830913092|520830913496|2078052794336|1081701888',Fl:'0|0|2523411746|573925526|2539686290|0|0|0|0|128',Status:v5.MEDUSA_EMULATOR_STATUS,Device:null};
 const medusaRnd={Message:593892428,Key:1766845771,Packed:594242347};
 const qPlaySM3=sm3(Buffer.from(qPlay));
 const dPlay=v5.f13V5(qPlaySM3,createHash('md5').update(bPlay).digest(),1763460003);
 assert.ok(dPlay);
 assert.equal(
  v5.assembleMedusaV5(qPlaySM3,dPlay,1763460003,'1234567890123456',medusaEnv,medusaRnd,sm3),
  'pkMcaY4IU6PqNhEqnPayRYEu0D9L7QABr4orY2snAXkDGHTFgeyv81UaKL+6vAVlws1IFg8MXbCgweYBdp2XbuX2bUyngMwyLI+X8hmDTjKr+JDJpgy78AvuSm4W6C/ULpr65nDuTOWg8TlLLWoCG49c6euz4Gj0hGg2L4HG6YB44wPBGBQyB7i3fm2HJmb1fqogeB7szNLHDK083oQXmMJQmArciet7M8ryhwdz0wKuTCv57Rp6sKy6kJpd0bV2BWtfp7dNqKCSSSCnPwXngat7rLEBnKWVtHbNYhWQ2wl5LX1+tHM5wV0HCOqenpca/a7Clj7ZLRxf+FTdaP+Gj4qrGWoelig6Hbwe4XlOja1FArxmzP+E470DiuIyvIhdd1u2fOEawXDZquzj56lBzoiM/1F3h7iv4ti/AD7A28STFEWKbQl758eFfVX1WfBG5LQAF+M3s8FwZvl34hYcyc3jnEgWU6nFGsGrmCeXRFC2+RE9bUe/Mcc4mpp5zmwQYVU+0KKrQtT8R0pK1XERMzzsZLMaGruQRGjEEJnSYQmQeJFmqjJWL6//I5nZ6qnhPok2LtpYBcYBgaGCw3kzXATWgrV6DSYb7rHAiQXgY5HxJLb1t07C+9A+QCCSjkpzyGCOsu/kdBN3Pnq0iQUWNwHho2jnrjFr6lGNyAB7JGFSVgRQvHs90WGh+jiBpPrwNtemhYLKCV3O/FnrmzWdxb4buec2b6B7Rnpo3VUP9X1uBAE6pcVbOrlST6IsoeFrjQM1B8SQ4LKdkzo4yN7OqQZMRDgFCiNBjOCdhC2W+H2+zaCuXUrJZi/qHrIt5dOx9vOJYKFoPGe5zz9JXFz/JYJWROHmWSlUWWpKvXk2/HUbF+fThEw/Q3eWT2ELSuBISZlpEZVV28cREemZVFuAms9rVHZgrRE4/YZhJPfIpk4WQplYz6YIPRRTmDAMbZ/UqMyRFKlDN77u/7hIeuNjMcTdNf3V8rAEBcakAZVwWParXjr/+x7EJ9HNZZ0jsnoE11c+svs+K/0yBY7tOUL+1B0fuFRSmzFm2zqwjatpIH2HvRC7p+OfONt6CB16rIrcyC/XxP03phW7cqUOvZTet4fb//2H2//1T2k='
 );

 // Real-device status (369, never 377) and deterministic device block layout
 const defEnv=v5.defaultMedusaEnv(1763459000000);
 assert.equal(defEnv.Status,369);
 assert.notEqual(defEnv.Status,377);
 const devQuery='device_platform=android&device_type=23127PN0CC&device_brand=Xiaomi&os_version=14&version_name=7.4.3.32&device_id=1234567890123456';
 const derived=v5.medusaDeviceOf(devQuery,'1234567890123456');
 assert.ok(derived);
 assert.deepEqual(derived,v5.medusaDeviceOf(devQuery,'1234567890123456'));
 assert.equal(derived.Model,'23127PN0CC');
 assert.equal(derived.Brand,'Xiaomi');
 assert.ok(derived.StorageFreeGB<derived.StorageGB && derived.MemoryFreeGB<derived.MemoryGB);
 const msg1=v5.medusaV5Message(qPlaySM3,dPlay,1763460000,'1234567890123456',{...defEnv,Device:derived},{Message:0,Key:0,Packed:0});
 const msg2=v5.medusaV5Message(qPlaySM3,dPlay,1763460000,'1234567890123456',{...defEnv,Device:derived},{Message:0,Key:0,Packed:0});
 assert.ok(msg1.includes(Buffer.from('23127PN0CC')));
 assert.ok(msg1.includes(v5.MEDUSA_DEVICE_FLAGS));
 // Zigzag sint32 for tag 21 (21<<3 = 168 -> 0xa8, 0x01) and value 369 (369*2 = 738 -> 0xe2, 0x05)
 assert.ok(msg1.includes(Buffer.from([0xa8,0x01,0xe2,0x05])));
 assert.notDeepEqual(msg1,msg2);
 const signedReq=signRequest('/reading/bookapi/search/tab/v',[['device_type','23127PN0CC'],['device_brand','Xiaomi'],['os_version','14'],['version_name','7.4.3.32'],['device_id','1234567890123456']],{now:1763460000138,deviceId:'1234567890123456'});
 assert.equal(signedReq.headers['x-gorgon'].slice(8,12),'0000');
});

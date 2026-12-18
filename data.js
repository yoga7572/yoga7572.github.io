// Public projects only. Dates are repository creation or contribution dates (UTC).
window.SITE = {
  name: 'yoga7572', github: 'yoga7572', updated: 'Dec 2026',
  now: [
    ['Building', 'Magpie · 让每次调用都能找到所属的会话。'],
    ['Playing', 'Otter Dash，一只水獭的水上冒险。'],
    ['Exploring', '怎样把 AI 生成的 3D 网格放进模拟器？'],
    ['Thinking', '换了日志文件，怎样接着算上一轮的用量？'],
  ],
  avatar: {title: 'Little lamb', alt: '戴着小羊帽，双手托腮的小羊'},
  cities: [
    ['Taipei', 25.04, 121.56], ['Tokyo',35.68,139.69], ['Sydney',-33.87,151.21],
    ['Singapore',1.29,103.85], ['London',51.51,-0.13], ['Cairo',30.04,31.24],
    ['New York',40.71,-74.01], ['Toronto',43.65,-79.38], ['San Francisco',37.77,-122.42],
    ['São Paulo',-23.55,-46.63], ['Reykjavík',64.15,-21.94], ['Cape Town',-33.92,18.42]
  ].map(([place,lat,lon])=>({place,lat,lon,key:place,n:1})),
  occasions: {
    timeZone: 'Asia/Taipei',
    list: [
      { name: 'Winter Solstice', sun: 270, hold: 'dumpling', more: '#/kitchen', dish: 'Dumplings', text: '冬至，给小羊煮一锅饺子。' },
      { name: 'Laba Festival', on: ['2027-01-15'], hold: 'congee', text: 'a pot of Laba congee, and the countdown to the New Year begins' },
      { name: 'Lunar New Year', on: ['2027-02-06'], hold: 'lantern', text: '小羊提着灯笼来拜年。' },
      { name: 'Lantern Festival', on: ['2027-02-20'], hold: 'tangyuan', text: 'the first full moon of the year, and a bowl of tangyuan' },
      { name: 'Dragon Boat Festival', on: ['2027-06-09'], hold: 'zongzi', text: 'zongzi, sticky rice wrapped in bamboo leaves' },
      { name: 'Mid-Autumn Festival', on: ['2027-09-15'], hold: 'mooncake', text: 'mooncakes, and the fullest moon of the year' },
    ],
  },

  walker: {
    eye: [6, 8],
    props: {
      dumpling: { at: [10, 9], rows: ['...###...', '..#o#o#..', '.#o#o#o#.', '#ooooooo#', '.#######.'] },
      congee: { at: [10, 8], rows: ['..#..#.', '...#..#', '..#..#.', '#######', '#ooooo#', '.#ooo#.', '..###..'] },
      lantern: { at: [12, 7], rows: ['...#...', '.#####.', '#o#o#o#', '#o#o#o#', '.#####.', '...#...', '..#.#..'] },
      tangyuan: { at: [10, 10], rows: ['.##.##.', '#oo#oo#', '#######', '#ooooo#', '.#ooo#.', '..###..'] },
      zongzi: { at: [10, 9], rows: ['...#...', '..#o#..', '.#ooo#.', '#######', '#ooooo#', '#######'] },
      mooncake: { at: [10, 10], rows: ['.#####.', '#o#o#o#', '##ooo##', '#o###o#', '##ooo##', '.#####.'] },
    },
    umbrella: {
      at: [-2, -5],
      rows: [
        '.......#.......',
        '...#########...',
        '.#############.',
        '###############',
        '.......#.......',
      ],
    },
    // A woolly hood, two curled horns and alternating feet.
    frames: [['....#...#...', '...##...##..'],['.....#.#....','.....##.##..']].map(feet=>[
      '....####....',
      '..##oooo##..',
      '.#o#oooo#o#.',
      '.##oo##oo##.',
      '#oo######oo#',
      '#o####oo##o#',
      '.####oooo##.',
      '.###oooooo#.',
      '..#ooo#ooo#.',
      '..#ooooooo#.',
      '...##ooo##..',
      '....#####...',
      '...#oo#oo#..',
      '..#ooo#ooo#.',
      '...#######..',...feet])
  },
  reading: [
    {title:'Magpie',author:'Codex · Local sessions',note:'一个任务拆成几个子代理后，日志分散在不同文件里。先找回父子关系，再统计每个子代理的请求和费用。',links:[
      ['上下文 · 目录扫描','zrtzrt/magpie-context/pull/2'],['刷新索引','zrtzrt/magpie-context/pull/1'],['Agent 办公室','QingJ01/magpie-agent-office/pull/11'],['洞察','vika2603/magpie-insights/pull/1']]},
    {title:'Otter Dash',author:'HTML · Arcade',note:'一条河，一只水獭。一个在浏览器里运行的街机小游戏原型。',links:[['项目源码','yoga7572/otter-dash']]},
    {title:'Midjourney Proxy',author:'Parser · PR #105',note:'参数里也会出现连字符。这个小修复让解析器保留完整的参数值。',links:[['已合并的改动','trueai-org/midjourney-proxy/pull/105']]},
    {title:'SimReady Fixup',author:'Python · GLB',note:'从一张看起来正确的网格，到一个可以参与物理仿真的对象，还需要补哪些信息？',links:[['项目源码','yoga7572/simready-fixup']]},
    {title:'Little Lamb',author:'HTML · Canvas · SVG',note:'这座小站的源码，以及启发它的那座像素小站。',links:[['本站','yoga7572/yoga7572.github.io'],['Xinrui Zhou 的原作','xinrui-z/xinrui-z.github.io']]}
  ],
  kitchen:{ dishes:['Fried rice','Tofu soup'], pastries:['Milk bread','Steamed buns'],filled:['Dumplings','Wontons'] }
};
const params = new URLSearchParams(location.search);
window.SITE.weather = window.SITE.cities.find(c=>c.key===params.get('city')) || window.SITE.cities[0];
window.LIFE = {
  start:'2026-10-01',
  limbs:[
    ['mesh','SimReady','2026-10-07','Oct 07','让生成的 GLB 网格适用于物理仿真。','yoga7572/simready-fixup'],
    ['parser','Image tools','2026-11-09','Nov 09','修复 Midjourney Proxy 参数值中连字符的解析问题。','trueai-org/midjourney-proxy/pull/105'],
    ['otter','Otter Dash','2026-12-03','Dec 03','把水獭的水上冒险做成浏览器小游戏。','yoga7572/otter-dash'],
    ['magpie','Magpie','2026-12-18','Dec 18','四个 PR，三个插件。让本地日志讲清楚主会话和子代理分别用了多少 token。','yoga7572.github.io']
  ].map(([key,name,start,span,blurb,repo],i)=>({
    key,name,start,span,end:['2026-11-09','2026-12-03','2026-12-18','now'][i],
    blurb,more:'#/reading',page:{label:span,title:name,when:start,text:blurb,url:i===3?'#/reading':'https://github.com/'+repo}
  })),
  vines:[
    {label:'build',title:'个人项目',text:'从模拟器里的网格到浏览器里的水獭。',more:'#/reading'},
    {label:'patch',title:'上游贡献',text:'从一个解析问题到一组会话统计修复。',more:'#/reading'},
    {label:'web',title:'小羊的像素小站',text:'一只会打伞的小羊和一张可以旋转的世界地图。',more:'#/visitors'}
  ],
  marks:[
    {vine:'build',date:'2026-10-07',title:'SimReady Fixup',text:'创建仿真资产工具仓库。'},
    {vine:'patch',date:'2026-11-10',title:'PR #105 merged',text:'参数解析修复合入上游。'},
    {vine:'build',date:'2026-12-03',title:'Otter Dash',text:'水獭小游戏仓库上线。'},
    {vine:'patch',date:'2026-12-18',title:'Magpie',text:'向三个插件提交四个 PR。'},
    {vine:'web',date:'2026-12-18',title:'Hello, world',text:'小羊的个人网站上线。'}
  ]
};

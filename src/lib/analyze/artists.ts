/**
 * Extensible artist database used to recognise music signals in Instagram data.
 *
 * - `names`: lowercase spellings matched with word boundaries in shared captions/links.
 * - `handles`: Instagram usernames. Only handles with high confidence are listed; a wrong handle
 *   simply never matches. Add more via pull request.
 * - `strict`: the name is also an ordinary word ("future", "cro"), so it is only matched via
 *   handle or hashtag.
 * - `image`: optional path below /public/artists for a properly licensed photo. When absent the UI
 *   renders a generated typographic cover instead.
 */
export interface Artist {
  id: string
  name: string
  names: string[]
  handles?: string[]
  genre: 'Deutschrap' | 'Rap' | 'Hip-Hop' | 'Pop' | 'R&B' | 'Latin' | 'Afro' | 'Electronic' | 'Rock' | 'Indie'
  scene: 'DE' | 'AT' | 'CH' | 'US' | 'UK' | 'CA' | 'FR' | 'INT'
  strict?: boolean
  image?: string
}

const a = (id: string, name: string, genre: Artist['genre'], scene: Artist['scene'], extra: Partial<Artist> = {}): Artist => ({
  id,
  name,
  names: [name.toLowerCase(), ...(extra.names ?? [])],
  genre,
  scene,
  ...extra,
})

export const ARTISTS: Artist[] = [
  // Deutschrap & German-speaking hip-hop
  a('apache207', 'Apache 207', 'Deutschrap', 'DE', { names: ['apache207'], handles: ['apache_207'] }),
  a('capitalbra', 'Capital Bra', 'Deutschrap', 'DE', { names: ['capitalbra'], handles: ['capitalbra'] }),
  a('rafcamora', 'RAF Camora', 'Deutschrap', 'AT', { names: ['raf camora', 'rafcamora'], handles: ['rafcamora'] }),
  a('bonezmc', 'Bonez MC', 'Deutschrap', 'DE', { names: ['bonez mc', 'bonezmc'], handles: ['bonez187'] }),
  a('187', '187 Strassenbande', 'Deutschrap', 'DE', { names: ['187 strassenbande', '187 straßenbande'] }),
  a('luciano', 'Luciano', 'Deutschrap', 'DE', { strict: true }),
  a('ufo361', 'Ufo361', 'Deutschrap', 'DE', { handles: ['ufo361'] }),
  a('shirindavid', 'Shirin David', 'Deutschrap', 'DE', { names: ['shirindavid'], handles: ['shirindavid'] }),
  a('haftbefehl', 'Haftbefehl', 'Deutschrap', 'DE', { handles: ['haftbefehl'] }),
  a('kontrak', 'Kontra K', 'Deutschrap', 'DE', { names: ['kontrak'] }),
  a('sido', 'Sido', 'Deutschrap', 'DE', { strict: true, handles: ['sido'] }),
  a('bushido', 'Bushido', 'Deutschrap', 'DE', { strict: true }),
  a('kollegah', 'Kollegah', 'Deutschrap', 'DE'),
  a('farid', 'Farid Bang', 'Deutschrap', 'DE', { names: ['faridbang'] }),
  a('gzuz', 'Gzuz', 'Deutschrap', 'DE'),
  a('cro', 'Cro', 'Deutschrap', 'DE', { strict: true, handles: ['cro'] }),
  a('marteria', 'Marteria', 'Deutschrap', 'DE'),
  a('casper', 'Casper', 'Deutschrap', 'DE', { strict: true }),
  a('kool savas', 'Kool Savas', 'Deutschrap', 'DE', { names: ['koolsavas'] }),
  a('samra', 'Samra', 'Deutschrap', 'DE', { strict: true }),
  a('miksu', 'Miksu / Macloud', 'Electronic', 'DE', { names: ['miksu', 'macloud'] }),
  a('pashanim', 'Pashanim', 'Deutschrap', 'DE', { handles: ['pashanim'] }),
  a('skiaggu', 'Ski Aggu', 'Deutschrap', 'DE', { names: ['skiaggu'], handles: ['skiaggu'] }),
  a('badmomzjay', 'Badmómzjay', 'Deutschrap', 'DE', { names: ['badmomzjay'], handles: ['badmomzjay'] }),
  a('ninachuba', 'Nina Chuba', 'Pop', 'DE', { names: ['ninachuba'], handles: ['ninachuba'] }),
  a('makko', 'Makko', 'Deutschrap', 'DE', { strict: true }),
  a('t-low', 'T-Low', 'Deutschrap', 'DE', { names: ['tlow', 't low'] }),
  a('sirovidi', 'Sira', 'Deutschrap', 'DE', { strict: true }),
  a('reezy', 'Reezy', 'Deutschrap', 'DE', { strict: true }),
  a('edo', 'Edo Saiya', 'Deutschrap', 'DE', { names: ['edosaiya'] }),
  a('symba', 'Symba', 'Deutschrap', 'DE', { strict: true }),
  a('kasimir', 'Kasimir1441', 'Deutschrap', 'DE', { names: ['kasimir 1441'] }),
  a('loredana', 'Loredana', 'Deutschrap', 'CH', { strict: true }),
  a('ayliva', 'Ayliva', 'Pop', 'DE'),
  a('juju', 'Juju', 'Deutschrap', 'DE', { strict: true }),
  a('kitschkrieg', 'Kitschkrieg', 'Deutschrap', 'DE'),
  a('trettmann', 'Trettmann', 'Deutschrap', 'DE'),
  a('k.i.z', 'K.I.Z', 'Deutschrap', 'DE', { names: ['k.i.z.', 'kiz'], strict: true }),
  a('mero', 'Mero', 'Deutschrap', 'DE', { strict: true }),
  a('dardan', 'Dardan', 'Deutschrap', 'DE', { strict: true }),
  a('olexesh', 'Olexesh', 'Deutschrap', 'DE'),
  a('azet', 'Azet', 'Deutschrap', 'DE', { strict: true }),
  a('zuna', 'Zuna', 'Deutschrap', 'DE', { strict: true }),
  a('luvre47', 'Luvre47', 'Deutschrap', 'DE'),
  a('bausa', 'Bausa', 'Deutschrap', 'DE'),
  a('provinz', 'Provinz', 'Indie', 'DE', { strict: true }),
  a('montez', 'Montez', 'Deutschrap', 'DE', { strict: true }),
  a('jamule', 'Jamule', 'Deutschrap', 'DE'),
  a('ot', 'OG Keemo', 'Deutschrap', 'DE', { names: ['ogkeemo'] }),
  a('kayef', 'KAYEF', 'Deutschrap', 'DE', { strict: true }),

  // International rap / hip-hop
  a('drake', 'Drake', 'Rap', 'CA', { strict: true, handles: ['champagnepapi'] }),
  a('kendrick', 'Kendrick Lamar', 'Rap', 'US', { names: ['kendricklamar'], handles: ['kendricklamar'] }),
  a('travis', 'Travis Scott', 'Rap', 'US', { names: ['travisscott'], handles: ['travisscott'] }),
  a('future', 'Future', 'Rap', 'US', { strict: true, handles: ['future'] }),
  a('21savage', '21 Savage', 'Rap', 'US', { names: ['21savage'], handles: ['21savage'] }),
  a('ye', 'Kanye West', 'Rap', 'US', { names: ['kanye', 'kanyewest'] }),
  a('jcole', 'J. Cole', 'Rap', 'US', { names: ['j cole', 'jcole'], handles: ['realcoleworld'] }),
  a('eminem', 'Eminem', 'Rap', 'US', { handles: ['eminem'] }),
  a('nicki', 'Nicki Minaj', 'Rap', 'US', { names: ['nickiminaj'], handles: ['nickiminaj'] }),
  a('cardi', 'Cardi B', 'Rap', 'US', { names: ['cardib', 'iamcardib'], handles: ['iamcardib'] }),
  a('megan', 'Megan Thee Stallion', 'Rap', 'US', { names: ['theestallion'], handles: ['theestallion'] }),
  a('doja', 'Doja Cat', 'Rap', 'US', { names: ['dojacat'], handles: ['dojacat'] }),
  a('playboicarti', 'Playboi Carti', 'Rap', 'US', { names: ['playboicarti', 'carti'], handles: ['playboicarti'] }),
  a('lilbaby', 'Lil Baby', 'Rap', 'US', { names: ['lilbaby'], handles: ['lilbaby'] }),
  a('liluzi', 'Lil Uzi Vert', 'Rap', 'US', { names: ['lil uzi', 'liluzivert'], handles: ['liluzivert'] }),
  a('tylerthecreator', 'Tyler, The Creator', 'Rap', 'US', { names: ['tyler the creator', 'tylerthecreator'] }),
  a('asap', 'A$AP Rocky', 'Rap', 'US', { names: ['asap rocky', 'asaprocky'], handles: ['asaprocky'] }),
  a('centralcee', 'Central Cee', 'Rap', 'UK', { names: ['centralcee', 'cench'], handles: ['centralcee'] }),
  a('dave', 'Dave', 'Rap', 'UK', { strict: true }),
  a('stormzy', 'Stormzy', 'Rap', 'UK', { handles: ['stormzy'] }),
  a('metro', 'Metro Boomin', 'Hip-Hop', 'US', { names: ['metroboomin'], handles: ['metroboomin'] }),
  a('gunna', 'Gunna', 'Rap', 'US', { handles: ['gunna'] }),
  a('youngthug', 'Young Thug', 'Rap', 'US', { names: ['youngthug'] }),
  a('glorilla', 'GloRilla', 'Rap', 'US', { handles: ['glorillapimp'] }),
  a('icespice', 'Ice Spice', 'Rap', 'US', { names: ['icespice'], handles: ['icespice'] }),
  a('lilwayne', 'Lil Wayne', 'Rap', 'US', { names: ['lilwayne'] }),
  a('snoop', 'Snoop Dogg', 'Hip-Hop', 'US', { names: ['snoopdogg'], handles: ['snoopdogg'] }),
  a('50cent', '50 Cent', 'Hip-Hop', 'US', { names: ['50cent'], handles: ['50cent'] }),
  a('jayz', 'JAY-Z', 'Hip-Hop', 'US', { names: ['jay z', 'jay-z'] }),
  a('ninho', 'Ninho', 'Rap', 'FR'),
  a('pnl', 'PNL', 'Rap', 'FR', { strict: true }),
  a('sch', 'SCH', 'Rap', 'FR', { strict: true }),
  a('kencarson', 'Ken Carson', 'Rap', 'US', { names: ['kencarson'] }),
  a('yeat', 'Yeat', 'Rap', 'US', { strict: true }),
  a('lilyachty', 'Lil Yachty', 'Rap', 'US', { names: ['lilyachty'] }),
  a('postmalone', 'Post Malone', 'Pop', 'US', { names: ['postmalone'], handles: ['postmalone'] }),
  a('juicewrld', 'Juice WRLD', 'Rap', 'US', { names: ['juicewrld', 'juice world'] }),
  a('xxxtentacion', 'XXXTENTACION', 'Rap', 'US', { names: ['xxxtentacion'] }),

  // Pop, R&B, Latin, Afro, Electronic
  a('taylor', 'Taylor Swift', 'Pop', 'US', { names: ['taylorswift', 'taylor swift'], handles: ['taylorswift'] }),
  a('weeknd', 'The Weeknd', 'R&B', 'CA', { names: ['the weeknd', 'theweeknd'], handles: ['theweeknd'] }),
  a('billie', 'Billie Eilish', 'Pop', 'US', { names: ['billieeilish'], handles: ['billieeilish'] }),
  a('sabrina', 'Sabrina Carpenter', 'Pop', 'US', { names: ['sabrinacarpenter'], handles: ['sabrinacarpenter'] }),
  a('olivia', 'Olivia Rodrigo', 'Pop', 'US', { names: ['oliviarodrigo'], handles: ['oliviarodrigo'] }),
  a('dualipa', 'Dua Lipa', 'Pop', 'UK', { names: ['dualipa'], handles: ['dualipa'] }),
  a('ariana', 'Ariana Grande', 'Pop', 'US', { names: ['arianagrande'], handles: ['arianagrande'] }),
  a('sza', 'SZA', 'R&B', 'US', { strict: true, handles: ['sza'] }),
  a('chappell', 'Chappell Roan', 'Pop', 'US', { names: ['chappellroan'], handles: ['chappellroan'] }),
  a('charli', 'Charli xcx', 'Pop', 'UK', { names: ['charli xcx', 'charlixcx'], handles: ['charli_xcx'] }),
  a('rihanna', 'Rihanna', 'Pop', 'US', { handles: ['badgalriri'] }),
  a('beyonce', 'Beyoncé', 'Pop', 'US', { names: ['beyonce'], handles: ['beyonce'] }),
  a('edsheeran', 'Ed Sheeran', 'Pop', 'UK', { names: ['edsheeran'], handles: ['teddysphotos'] }),
  a('brunomars', 'Bruno Mars', 'Pop', 'US', { names: ['brunomars'], handles: ['brunomars'] }),
  a('ladygaga', 'Lady Gaga', 'Pop', 'US', { names: ['ladygaga'], handles: ['ladygaga'] }),
  a('rosé', 'ROSÉ', 'Pop', 'INT', { names: ['rose blackpink', 'roses_are_rosie'], handles: ['roses_are_rosie'] }),
  a('blackpink', 'BLACKPINK', 'Pop', 'INT', { handles: ['blackpinkofficial'] }),
  a('bts', 'BTS', 'Pop', 'INT', { strict: true, handles: ['bts.bighitofficial'] }),
  a('badbunny', 'Bad Bunny', 'Latin', 'INT', { names: ['badbunny'], handles: ['badbunnypr'] }),
  a('karolg', 'KAROL G', 'Latin', 'INT', { names: ['karolg', 'karol g'], handles: ['karolg'] }),
  a('rosalia', 'ROSALÍA', 'Latin', 'INT', { names: ['rosalia'], handles: ['rosalia.vt'] }),
  a('burna', 'Burna Boy', 'Afro', 'INT', { names: ['burnaboy'], handles: ['burnaboygram'] }),
  a('rema', 'Rema', 'Afro', 'INT', { strict: true }),
  a('tems', 'Tems', 'Afro', 'INT', { strict: true }),
  a('fredagain', 'Fred again..', 'Electronic', 'UK', { names: ['fred again', 'fredagain'] }),
  a('davidguetta', 'David Guetta', 'Electronic', 'FR', { names: ['davidguetta'], handles: ['davidguetta'] }),
  a('calvin', 'Calvin Harris', 'Electronic', 'UK', { names: ['calvinharris'], handles: ['calvinharris'] }),
  a('mariah', 'Mariah Carey', 'Pop', 'US', { names: ['mariahcarey'], handles: ['mariahcarey'] }),
  a('coldplay', 'Coldplay', 'Rock', 'UK', { handles: ['coldplay'] }),
  a('linkinpark', 'Linkin Park', 'Rock', 'US', { names: ['linkinpark'], handles: ['linkinpark'] }),
  a('tate', 'Tate McRae', 'Pop', 'CA', { names: ['tatemcrae'], handles: ['tatemcrae'] }),
  a('benson', 'Benson Boone', 'Pop', 'US', { names: ['bensonboone'], handles: ['bensonboone'] }),
  a('gracie', 'Gracie Abrams', 'Pop', 'US', { names: ['gracieabrams'], handles: ['gracieabrams'] }),
  a('zartmann', 'Zartmann', 'Pop', 'DE'),
  a('paula', 'Paula Hartmann', 'Pop', 'DE', { names: ['paulahartmann'] }),
  a('helene', 'Helene Fischer', 'Pop', 'DE', { names: ['helenefischer'] }),
  a('aaa', 'AnnenMayKantereit', 'Indie', 'DE', { names: ['annenmaykantereit'] }),
]

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export interface CompiledArtist {
  artist: Artist
  re: RegExp | null
  handles: Set<string>
}

export function compileArtists(list: Artist[] = ARTISTS): CompiledArtist[] {
  return list.map((artist) => {
    const parts: string[] = []
    for (const n of artist.names) {
      const compact = n.replace(/\s+/g, '')
      parts.push(`#${escape(compact)}`)
      if (!artist.strict) parts.push(`(?<![\\p{L}\\p{N}_])${escape(n)}(?![\\p{L}\\p{N}_])`)
    }
    for (const h of artist.handles ?? []) parts.push(`@${escape(h)}(?![\\w.])`)
    return {
      artist,
      re: parts.length ? new RegExp(parts.join('|'), 'iu') : null,
      handles: new Set((artist.handles ?? []).map((h) => h.toLowerCase())),
    }
  })
}

const STRINGS = {
    COMPANION_SHORTLINE: "Можеш застосувати на нього ще один клас та дати йому одну шмотку.",
    COMPANION_LONGLINE: "Можеш застосувати на нього ще один клас та дати йому одну шмотку. Якщо втрачаєш Найомничка, клас до тебе повертається, та шмотку втрачаєш із ним. Можеш підставити Найомничка щоб піти від відповідальності за провальний івент.",
    ALBUM_LONGLINE: "Міксуй альбоми на вечірках, один жанр - сильніший ефект.",
    ALBUM_LONGLINE_2: "Міксуй альбоми на вечірках, один жанр - сильніший ефект.<br><br>Комбінуй звук в одному жанрі, щоб посилити враження",
    VINYL_LONGLINE: "Платівки можна ставити на вечірках з вініловим звуком.<br><br>Комбінуй звук в одному жанрі, щоб посилити враження",
    VINYL_LONGLINE_2: "Платівки можна ставити на вечірках з вініловим звуком.",
    DEMO_LONGLINE: "Демо можна відправити Лейблу, зіграти на вечірці <br>або навідь видати на вінілі.<br><br>Більше людей його почують, більше шанс на нове замовлення.<br>Комбінуй звук в одному жанрі, щоб посилити враження",
    DEMO_LONGLINE_SHORT: "Демо можна відправити Лейблу, зіграти на вечірці <br>або навідь видати на вінілі. <br><br>Комбінуй звук в одному жанрі, щоб посилити враження",
    DEMO_LONGLINE_SHORT_2: "Демо можна відправити Лейблу, зіграти на вечірці <br>або навідь видати на вінілі. <br><br>Більше людей його почують, більше шанс на нове замовлення.",
    DEMO_LONGLINE_SHORT_3: "Демо можна відправити Лейблу, зіграти на вечірці <br>або навідь видати на вінілі."
}

class DNECard {
    constructor(id, name, description, img, collection = "all") {
        this.id = id;
        this.name = name;
        this.description = description;
        this.img = img;
        this.collection = collection;
    }
}

class DNELootCard extends DNECard {
    constructor(id, name, description, img, bonus, cost, limits, longline, qr, isBuild, isHide, type = "loot", credits = null) {
        super(id, name, description, img);
        this.bonus = bonus;
        this.cost = cost;
        this.limits = limits;
        this.longline = longline;
        this.qr = qr;
        this.isBuild = isBuild;
        this.isHide = isHide;
        this.type = type;
        this.credits = credits;
    }
}

const LootArr = [];
// $$$$$$\   $$$$$$\  $$\   $$\ $$\   $$\ $$$$$$$\
// $$  __$$\ $$  __$$\ $$ |  $$ |$$$\  $$ |$$  __$$\
// $$ /  \__|$$ /  $$ |$$ |  $$ |$$$$\ $$ |$$ |  $$ |
// \$$$$$$\  $$ |  $$ |$$ |  $$ |$$ $$\$$ |$$ |  $$ |
//  \____$$\ $$ |  $$ |$$ |  $$ |$$ \$$$$ |$$ |  $$ |
// $$\   $$ |$$ |  $$ |$$ |  $$ |$$ |\$$$ |$$ |  $$ |
// \$$$$$$  | $$$$$$  |\$$$$$$  |$$ | \$$ |$$$$$$$  |
//  \______/  \______/  \______/ \__|  \__|\_______/

const FUNKADELIC_LONGLINE = "";
const FUNKADELIC_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("vinyl-funkadelic", `FUNKADELIC`, FUNKADELIC_LONGLINE, "img/sound/vinyl-funkadelic.jpg", 9, 2200, "Платівка, 69m of Psychodelic Funk", FUNKADELIC_SHORTLINE, "", true, true, "sound", "https://youtu.be/7QSV1AfXeN4"));

const KILL_YOUR_ENEMIES_LONGLINE = "";
const KILL_YOUR_ENEMIES_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-kill-your-enemy", "Kill Your Enemy", KILL_YOUR_ENEMIES_LONGLINE, "img/sound/album-kill-your-enemy.jpg", 8, 0, "Альбом, 46m of Coldwave Techno EBM", KILL_YOUR_ENEMIES_ALBUM_SHORTLINE, "", true, true, "sound", "https://khoinix.bandcamp.com/album/kill-your-enemy"));

const NGOMA_INJECTIONS_LONGLINE = "";
const NGOMA_INJECTIONS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-ngoma-injections", "Ngoma Injection", NGOMA_INJECTIONS_LONGLINE, "img/sound/album-ngoma-injections.jpg", 5, 0, "Альбом, 36m of Tribal Techno", NGOMA_INJECTIONS_ALBUM_SHORTLINE, "", true, true, "sound", "https://hakunakulala.bandcamp.com/album/ngoma-injection"));

const AS_THE_LOVE_CONTINUES_LONGLINE = "";
const AS_THE_LOVE_CONTINUES_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-as-the-love-continues", "Delirious Rites", AS_THE_LOVE_CONTINUES_LONGLINE, "img/sound/album-as-the-love-continues.jpg", 9, 0, "Альбом, 62m of Alternative Rock", AS_THE_LOVE_CONTINUES_ALBUM_SHORTLINE, "", true, true, "sound", "https://mogwai.bandcamp.com/album/as-the-love-continues"));

const DELIRIOUS_RITES_LONGLINE = "";
const DELIRIOUS_RITES_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-delirious-rites", "Delirious Rites", DELIRIOUS_RITES_LONGLINE, "img/sound/album-delirious-rites.jpg", 3, 0, "Альбом, 33m of Doom Metal", DELIRIOUS_RITES_ALBUM_SHORTLINE, "", true, true, "sound", "https://thelastingdoserecords.bandcamp.com/album/delirious-rites-tld04"));

const VELOCIRAPTOR_LONGLINE = "";
const VELOCIRAPTOR_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-velociraptor", "Velociraptor!", VELOCIRAPTOR_LONGLINE, "img/sound/album-velociraptor.jpg", 7, 0, "Альбом, 50m of Psychodelic Indie Rock", VELOCIRAPTOR_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtube.com/playlist?list=PLW_J5FejjqccuDGW1Cd7WHawkVtGt83re&si=HDNvbu-yHyilNegj"));

const LOCKED_LONGLINE = "";
const LOCKED_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-locket", "Locket", LOCKED_LONGLINE, "img/sound/album-locket.jpg", 4, 0, "Альбом, 15m of Psychodelic Pop", LOCKED_ALBUM_SHORTLINE, "", true, true, "sound", "https://crumbtheband.bandcamp.com/album/locket"));

const NEVERODDOREVEN_LONGLINE = "";
const NEVERODDOREVEN_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-neveroddoreven", "Neveroddoreven", NEVERODDOREVEN_LONGLINE, "img/sound/album-neveroddoreven.jpg", 6, 0, "Альбом, 45m of Psychodelic Pop", NEVERODDOREVEN_ALBUM_SHORTLINE, "", true, true, "sound", "https://imonster.bandcamp.com/album/neveroddoreven-limited-edition-orange-vinyl"));

const ALL_LUNO_LONGLINE = "";
const ALL_LUNO_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-luno", "LUNO", ALL_LUNO_LONGLINE, "img/sound/album-luno.jpg", 3, 0, "Альбом, 32m of Experimental Indie Pop", ALL_LUNO_ALBUM_SHORTLINE, "", true, true, "sound", "https://bloodcultures.bandcamp.com/album/luno"));

const ALL_DESCEND_LONGLINE = "";
const ALL_DESCEND_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-all-descend", "All Descend", ALL_DESCEND_LONGLINE, "img/sound/album-all-descend.jpg", 2, 0, "Альбом, 37m of Stoner Metal", ALL_DESCEND_ALBUM_SHORTLINE, "", true, true, "sound", "https://terrablackband.bandcamp.com/album/all-descend"));

const I_FEEL_LIKE_PURPLE_LONGLINE = "";
const I_FEEL_LIKE_PURPLE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-i-feel-like-i-purple", "I Feel Like I'm Purple", I_FEEL_LIKE_PURPLE_LONGLINE, "img/sound/album-i-feel-like-i-purple.jpg", 5, 0, "Альбом, 47m of Psychodelic Blues Rock", I_FEEL_LIKE_PURPLE_ALBUM_SHORTLINE, "", true, true, "sound", "https://skelephant.bandcamp.com/album/i-feel-like-im-purple"));

const SLAUGTHER_NOSTALGIA_LONGLINE = "";
const SLAUGTHER_NOSTALGIA_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-slaughter-nostalgia", "Slaughter Nostalgia", SLAUGTHER_NOSTALGIA_LONGLINE, "img/sound/album-slaughter-nostalgia.jpg", 2, 0, "Альбом, 38m of Dark Industrial Lo-Fi", SLAUGTHER_NOSTALGIA_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/zVqMUekAbao"));

const TALES_OF_THE_MAD_MOON_LONGLINE = "";
const TALES_OF_THE_MAD_MOON_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-tales-of-the-mad-moon", "Tales of<br>the Mad Moon", TALES_OF_THE_MAD_MOON_LONGLINE, "img/sound/album-tales-of-the-mad-moon.jpg", 8, 0, "Альбом, 87m of Dark Dungeon Synth", TALES_OF_THE_MAD_MOON_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/gBmz4O41jfc"));

const OCTOBER_RUST_LONGLINE = "";
const OCTOBER_RUST_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("vinyl-october-rust", "OCTOBER RUST", OCTOBER_RUST_LONGLINE, "img/sound/vinyl-october-rust.png", 6, 0, "Платівка, 73m of Progressive Gothic Metal", OCTOBER_RUST_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/C5vqN44iK20"));

const PEOPLE_ARE_MACHINES_LONGLINE = "";
const PEOPLE_ARE_MACHINES_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-people-are-machines", "People Are Machines", PEOPLE_ARE_MACHINES_LONGLINE, "img/sound/album-people-are-machines.jpg", 3, 0, "Альбом, 51m of Psychodelic Blues Rock", PEOPLE_ARE_MACHINES_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/C5vqN44iK20"));

const MAYBE_WE_WILL_HUG_EACH_OTHER_IN_A_PAST_LIFE_LONGLINE = "";
const MAYBE_WE_WILL_HUG_EACH_OTHER_IN_A_PAST_LIFE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-maybe-we-will-hug-each-other-in-a-past-life", "Maybe we'll hug each other in a past life", MAYBE_WE_WILL_HUG_EACH_OTHER_IN_A_PAST_LIFE_LONGLINE, "img/sound/album-maybe-we-will-hug-each-other-in-a-past-life.jpg", 7, 0, "Альбом, 51m of Alternative Experimental Psychodelic Ambient", MAYBE_WE_WILL_HUG_EACH_OTHER_IN_A_PAST_LIFE_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/ix-6vG3qXPc"));

const TENDER_NEW_SIGNS_LONGLINE = "";
const TENDER_NEW_SIGNS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-tender-new-signs", "Tender New Signs", TENDER_NEW_SIGNS_LONGLINE, "img/sound/album-tender-new-signs.jpg", 5, 0, "Альбом, 40m of Alternative Indie", TENDER_NEW_SIGNS_ALBUM_SHORTLINE, "", true, true, "sound", "https://tamaryn.bandcamp.com/album/tender-new-signs"));

const COLOURMEINKINDNESS_LONGLINE = "";
const COLOURMEINKINDNESS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-colourmeinkindness", "Colourmein<br>kindness", COLOURMEINKINDNESS_LONGLINE, "img/sound/album-colourmeinkindness.jpg", 2, 0, "Альбом, 34m of Alternative Rock", COLOURMEINKINDNESS_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/o1f4V0nzUbA"));

const GOO_LONGLINE = "";
const GOO_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-goo", "Goo", GOO_LONGLINE, "img/sound/album-goo.jpg", 7, 0, "Альбом, 49m of Alternative Rock", GOO_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/k_1rqDKM_0E"));

const COME_MY_FANATICS_LONGLINE = "";
const COME_MY_FANATICS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-come-my-fanatics", "Come My Fanatics...", COME_MY_FANATICS_LONGLINE, "img/sound/album-come-my-fanatics.jpg", 8, 0, "Альбом, 51m of Doom Stoner", COME_MY_FANATICS_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtube.com/playlist?list=PLHTo__bpnlYUkFjUtEbiWFiMQQhmXGT12&si=nKq2Ee4scdEsEVWj"));

const SUPERCOVEN_LONGLINE = "";
const SUPERCOVEN_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-supercoven", "Supercoven", SUPERCOVEN_LONGLINE, "img/sound/album-supercoven.jpg", 7, 0, "Альбом, 32m of Doom Stoner", SUPERCOVEN_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtube.com/playlist?list=OLAK5uy_m_jE8Vf5mXb25RpWndmf0QG2KSuo3ZUTY&si=wFxbpzoP_N0c0SgM"));

const KOI_NO_YOKAN_LONGLINE = "";
const KOI_NO_YOKAN_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-koi-no-yokan", "Koi No Yokan", KOI_NO_YOKAN_LONGLINE, "img/sound/album-koi-no-yokan.jpg", 7, 0, "Альбом, 52m of Nu Metal Alternative", KOI_NO_YOKAN_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/5FoUNvoFFVY"));

const WHITE_PONY_LONGLINE = "";
const WHITE_PONY_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-white-pony", "White Pony", WHITE_PONY_LONGLINE, "img/sound/album-white-pony.jpg", 7, 0, "Альбом, 49m of Nu Metal Alternative", WHITE_PONY_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/v1npHeOskdQ"));

const AROUND_THE_FUR_LONGLINE = "";
const AROUND_THE_FUR_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-around-the-fur", "Around<br>The Fur", AROUND_THE_FUR_LONGLINE, "img/sound/album-around-the-fur.jpg", 8, 0, "Альбом, 74m of Nu Metal Alternative", AROUND_THE_FUR_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/Ybh-zGZbddU"));

const WITCHCULT_TODAY_LONGLINE = "";
const WITCHCULT_TODAY_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-witchcult-today", "Witchcult Today", WITCHCULT_TODAY_LONGLINE, "img/sound/album-witchcult-today.jpg", 6, 0, "Альбом, 59m of Doom Stoner", WITCHCULT_TODAY_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/Jzem_-At6F4"));

const LEGALIZE_DRUGS_LONGLINE = "";
const LEGALIZE_DRUGS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-legalize-drugs-and-murder", "Legalize Drugs & Murder", LEGALIZE_DRUGS_LONGLINE, "img/sound/album-legalize-drugs-and-murder.jpg", 8, 0, "Платівка, 35m of Doom Stoner", LEGALIZE_DRUGS_ALBUM_SHORTLINE, "", true, true, "sound", "https://witchfinderrecords.bandcamp.com/album/legalise-drugs-and-murder"));

const MEZZANINE_LONGLINE = "";
const MEZZANINE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("vinyl-mezzanine", "Mezzanine", MEZZANINE_LONGLINE, "img/sound/vinyl-mezzanine.png", 8, 0, "Платівка, 64m of Trip-Hop Downtempo", MEZZANINE_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/ORxdyjvfItk?si=nk4VFlyAMgjKEhX3"));

const NOSTALGIA_LONGLINE = "";
const NOSTALGIA_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-nostalgia", "Nostalgia", NOSTALGIA_LONGLINE, "img/sound/album-nostalgia.jpg", 8, 0, "Альбом, 40m of Trip-Hop Funk<br>Alternative Rock", NOSTALGIA_ALBUM_SHORTLINE, "", true, true, "sound", "https://skinshape.bandcamp.com/album/nostalgia"));

const ABANDON_LONGLINE = "";
const ABANDON_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-abandon", "Abandon", ABANDON_LONGLINE, "img/sound/album-abandon.jpg", 8, 0, "Альбом, 54m of Industrial Noise Drone", ABANDON_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_nsp6AcVc9JDEx6cIEEoiAU35P8hkoUUt4&si=Rg8DY7F3N29fLeR2"));

const BESTIAL_BURDEN_LONGLINE = "";
const BESTIAL_BURDEN_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-bestial-burden", "Bestial Burden", BESTIAL_BURDEN_LONGLINE, "img/sound/album-bestial-burden.jpg", 7, 0, "Альбом, 32m of Noise<br>Experimental Industrial", BESTIAL_BURDEN_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_mS37M653qOK-6JUXA1j6PD3ZzJvMFXqt0&si=irzLNkoQCwjlP-fy"));

const ALLAH_LAS_LONGLINE = "";
const ALLAH_LAS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-allah-las", "Allah-Las", ALLAH_LAS_LONGLINE, "img/sound/album-allah-las.jpg", 6, 0, "Альбом, 44m of Psychodelic Indie Rock", ALLAH_LAS_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/XMXACjSnEsM"));

const ANOTHER_SKINSHAPE_LONGLINE = "";
const ANOTHER_SKINSHAPE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-another-side-of-skinshape", "Another Side Of Skinshape", ANOTHER_SKINSHAPE_LONGLINE, "img/sound/album-another-side-of-skinshape.jpg", 7, 0, "Альбом, 37m of Trip-Hop Funk<br>Psychodelic Rock", ANOTHER_SKINSHAPE_ALBUM_SHORTLINE, "", true, true, "sound", "https://skinshape.bandcamp.com/album/another-side-of-skinshape"));

const SKINSHAPE_LONGLINE = "";
const SKINSHAPE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-skinshape", "Skinshape", SKINSHAPE_LONGLINE, "img/sound/album-skinshape.jpg", 9, 0, "Альбом, 34m of Trip-Hop Funk<br>Psychodelic Hip-Hop", SKINSHAPE_ALBUM_SHORTLINE, "", true, true, "sound", "https://skinshape.bandcamp.com/album/skinshape-lp"));

const LEVENDER_LONGLINE = "";
const LEVENDER_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-levender", "Lavender", LEVENDER_LONGLINE, "img/sound/album-levender.jpg", 7, 0, "Альбом, 10m of Cloud Hip-Hop", LEVENDER_ALBUM_SHORTLINE, "", true, true, "sound", "https://soundcloud.com/bruhman9/sets/yung-lean-lavender-ep"));

const PSYKOS_LONGLINE = "";
const PSYKOS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-psykos", "Psykos", PSYKOS_LONGLINE, "img/sound/album-psykos.jpg", 8, 0, "Альбом, 22m of Gothic Rock Post-punk", PSYKOS_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtube.com/playlist?list=PL8yOVXKR3_2AgLUcrK0DAIzBD2Bsz8uF5&si=tgdLQfGX2DA1L68m"));

const UNRENDERED_LONGLINE = "";
const UNRENDERED_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-unrendered", "UNRENDERED", UNRENDERED_LONGLINE, "img/sound/album-unrendered.jpg", 6, 0, "Альбом, 40m of Cloud Trap Hip-Hop", UNRENDERED_ALBUM_SHORTLINE, "", true, true, "sound", "https://soundcloud.com/teamsesh/sets/bones-unrendered"));

const HIGH_TIDE_IN_THE_SNAKES_NEST_LONGLINE = "";
const HIGH_TIDE_IN_THE_SNAKES_NEST_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-high-tide-in-the-snakes-nest", "High Tide in the Snake's Nest", HIGH_TIDE_IN_THE_SNAKES_NEST_LONGLINE, "img/sound/album-high-tide-in-the-snakes-nest.jpg", 9, 0, "Альбом, 27m of Cloud Trap Hip-Hop", HIGH_TIDE_IN_THE_SNAKES_NEST_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/29VLZTa4_MU"));

const MOON_LONGLINE = "";
const MOON_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-moon", "M.O.O.N", MOON_LONGLINE, "img/sound/album-moon.jpg", 9, 0, "Альбом, 20m of Techno House RnB Funk", MOON_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/29VLZTa4_MU"));

const ORACULAR_SPECTACULAR_LONGLINE = "";
const ORACULAR_SPECTACULAR_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-oracular-spectacular", "Oracular Spectacular", ORACULAR_SPECTACULAR_LONGLINE, "img/sound/album-oracular-spectacular.jpg", 7, 0, "Альбом, 41m of Psychodelic Indie", ORACULAR_SPECTACULAR_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/iL2gjEW81KM"));

const LOST_SUMMER_LONGLINE = "";
const LOST_SUMMER_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-lost-summer", "LOST SUMMER", LOST_SUMMER_LONGLINE, "img/sound/album-lost-summer.jpg", 7, 0, "Альбом, 45m of Experimental Indie<br>Synth-pop Post-punk", LOST_SUMMER_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtube.com/playlist?list=PLFE1QOlYmtYwEabtCEZ4UgCfJK9lcbdv9&si=f7xlKlU01dAyEMEI"));

const IDOL_EYES_LONGLINE = "";
const IDOL_EYES_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-idol-eyes", "Idol Eyes", IDOL_EYES_LONGLINE, "img/sound/album-idol-eyes.jpg", 6, 0, "Альбом, 26m of Psychodelic RnB", IDOL_EYES_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/XQP4BLnCpws?si=9kKGAi2kWkqr56LB"));

const ALBUM_MYDRIASIS_LONGLINE = "";
const ALBUM_MYDRIASIS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-midriasis", "MYDRIASIS", ALBUM_MYDRIASIS_LONGLINE, "img/sound/album-midriasis.jpg", 8, 0, "Альбом, 46m of Psychodelic Stoner", ALBUM_MYDRIASIS_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/vUHyWRjwL5A?si=6JBFzWTJVFpwad3V"));

const KYIV_ETERNAL_LONGLINE = "";
const KYIV_ETERNAL_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-kyiv-eternal", "Kyiv Eternal", KYIV_ETERNAL_LONGLINE, "img/sound/album-kyiv-eternal.jpg", 8, 0, "Альбом, 49m of Ambient Drone Glitch", KYIV_ETERNAL_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_nJA7ie5DKbfMpz547lV2vayh8uzgG5bzA&si=uoh3XBvffNQVJNMN"));

const ODE_TO_THE_SEA_LONGLINE = "";
const ODE_TO_THE_SEA_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-ode-to-the-sea", "Ode To<br>The Sea", ODE_TO_THE_SEA_LONGLINE, "img/sound/album-ode-to-the-sea.jpg", 2, 0, "Платівка, 45m of Experimental", ODE_TO_THE_SEA_ALBUM_SHORTLINE, "", true, true, "sound", "https://muscut.bandcamp.com/album/ode-to-the-sea"));

const UKRAINIAN_FIELD_NOTES_LONGLINE = "";
const UKRAINIAN_FIELD_NOTES_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-ukrainian-field-notes", "Ukrainian Field Notes", UKRAINIAN_FIELD_NOTES_LONGLINE, "img/sound/album-ukrainian-field-notes.jpg", 3, 0, "Альбом, 489m of Experimental Ambient", UKRAINIAN_FIELD_NOTES_ALBUM_SHORTLINE, "", true, true, "sound", "https://systemnapotvora.bandcamp.com/album/ukrainian-field-notes-va"));

const MADRIGALS_LONGLINE = "";
const MADRIGALS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("vinyl-madrigals", "Madrigals", MADRIGALS_LONGLINE, "img/sound/album-madrigals.jpg", 3, 0, "Платівка, 39m of Experimental Ambient", MADRIGALS_ALBUM_SHORTLINE, "", true, true, "sound", "https://heinali.bandcamp.com/album/madrigals"));

const EYE_OF_DELIRIOUS_LONGLINE = "";
const EYE_OF_DELIRIOUS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-eye-of-delirious", "Eye of Delirious", EYE_OF_DELIRIOUS_LONGLINE, "img/sound/album-eye-of-delirious.jpg", 4, 0, "Альбом, 40m of Experimental Ambient", EYE_OF_DELIRIOUS_ALBUM_SHORTLINE, "", true, true, "sound", "https://johnskingdom.bandcamp.com/album/eat-your-mind"));

const COME_ANGEL_LONGLINE = "";
const COME_ANGEL_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-come-angel", "Come, Angel", COME_ANGEL_LONGLINE, "img/sound/album-come-angel.jpg", 4, 0, "Альбом, 21m of Experimental Drone", COME_ANGEL_ALBUM_SHORTLINE, "", true, true, "sound", "https://offen.bandcamp.com/album/come-angel"));

const KOMBINEZON_LONGLINE = "";
const KOMBINEZON_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-kombinezon", "Kombinezon", KOMBINEZON_LONGLINE, "img/sound/album-kombinezon.jpg", 4, 0, "Альбом, 24m of Experimental Ambient", KOMBINEZON_ALBUM_SHORTLINE, "", true, true, "sound", "https://systemnapotvora.bandcamp.com/album/kombinezon"));

const TYSHA_LONGLINE = "";
const TYSHA_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-tysha", "Tysha", TYSHA_LONGLINE, "img/sound/album-tysha.jpg", 5, 0, "Альбом, 34m of Experimental Glitch Ambient", TYSHA_ALBUM_SHORTLINE, "", true, true, "sound", "https://standard-deviation.bandcamp.com/album/tysha"));

const WHEN_YOU_ARE_NOT_AT_HOME_LONGLINE = "";
const WHEN_YOU_ARE_NOT_AT_HOME_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-when-you-are-not-at-home", "When<br>you are<br>not<br>at home", WHEN_YOU_ARE_NOT_AT_HOME_LONGLINE, "img/sound/album-when-you-are-not-at-home.jpg", 5, 0, "Альбом, 98m of Experimental Techno", WHEN_YOU_ARE_NOT_AT_HOME_ALBUM_SHORTLINE, "", true, true, "sound", "https://mord.bandcamp.com/album/when-you-are-not-at-home"));

const TAKE_LONGLINE = "";
const TAKE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-take", "Take", TAKE_LONGLINE, "img/sound/album-take.jpg", 5, 0, "Альбом, 21m of<br>Experimental Electronic", TAKE_ALBUM_SHORTLINE, "", true, true, "sound", "https://tofudj.bandcamp.com/album/take"));

const THE_SOUND_OF_PSEUDOSCIENCE_LONGLINE = "";
const THE_SOUND_OF_PSEUDOSCIENCE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-the-sound-of-pseudoscience", "The<br>Sounds<br>Of<br>Pseudoscience", THE_SOUND_OF_PSEUDOSCIENCE_LONGLINE, "img/sound/album-the-sound-of-pseudoscience.jpg", 5, 0, "Платівка, 35m of Experimental Electronic", THE_SOUND_OF_PSEUDOSCIENCE_ALBUM_SHORTLINE, "", true, true, "sound", "https://muscut.bandcamp.com/album/the-sounds-of-pseudoscience"));

const VOICE_IN_MY_HEAD_LONGLINE = "";
const VOICE_IN_MY_HEAD_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-voice-in-my-head", "Voice In My Head", VOICE_IN_MY_HEAD_LONGLINE, "img/sound/album-voice-in-my-head.jpg", 6, 0, "Альбом, 22m of Techno House", VOICE_IN_MY_HEAD_ALBUM_SHORTLINE, "", true, true, "sound", "https://soundcloud.com/the-wicked-bass/borys"));

const SPADOK_LONGLINE = "";
const SPADOK_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-spadok", "С П А Д О К", SPADOK_LONGLINE, "img/sound/album-spadok.jpg", 6, 0, "Альбом, 80m of Ambient Drone<br>Experimental Electronic", SPADOK_ALBUM_SHORTLINE, "", true, true, "sound", "https://gasolinerecords.bandcamp.com/album/-"));

const HEAT_LONGLINE = "";
const HEAT_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-heat", "Heat", HEAT_LONGLINE, "img/sound/album-heat.jpg", 6, 0, "Альбом, 19m of Glitch<br>Experimental IDM", HEAT_ALBUM_SHORTLINE, "", true, true, "sound", "https://johnobject.bandcamp.com/album/heat"));

const EAT_YOUR_MIND_LONGLINE = "";
const EAT_YOUR_MIND_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-eat-your-mind", "Eat Your Mind", EAT_YOUR_MIND_LONGLINE, "img/sound/album-eat-your-mind.jpg", 6, 0, "Альбом, 19m of Experimental Electro", EAT_YOUR_MIND_ALBUM_SHORTLINE, "", true, true, "sound", "https://johnskingdom.bandcamp.com/album/eat-your-mind"));

const DUFFIOLOGY_LONGLINE = "";
const DUFFIOLOGY_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("vinyl-duffiology", "Duffiology", DUFFIOLOGY_LONGLINE, "img/sound/vinyl-duffiology.jpg", 6, 0, "Платівка, 23m of Electro Breakbeat", DUFFIOLOGY_ALBUM_SHORTLINE, "", true, true, "sound", "https://soundcloud.com/clommunity/a1-timur-basha-alex-savage-duffiology"));

const LOST_BUT_FOUND_LONGLINE = "";
const LOST_BUT_FOUND_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("vinyl-lost-but-found", "Lost but found", LOST_BUT_FOUND_LONGLINE, "img/sound/album-lost-but-found.jpg", 6, 0, "Платівка, 18m of Electronic Downtempo", LOST_BUT_FOUND_ALBUM_SHORTLINE, "", true, true, "sound", "https://soundcloud.com/detaliweare/dtl-001-qzzaargh-lost-but-found-snippets"));

const PO_TOBI_LONGLINE = "";
const PO_TOBI_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-po-tobi", "По тобі", PO_TOBI_LONGLINE, "img/sound/album-po-tobi.jpg", 7, 0, "Альбом, 17m of DnB Breakbeat Jungle", PO_TOBI_ALBUM_SHORTLINE, "", true, true, "sound", "https://yuvi.bandcamp.com/album/po-tobi"));

const AUTOPORTRACK_LONGLINE = "";
const AUTOPORTRACK_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-autoportrack", "autoportrack", AUTOPORTRACK_LONGLINE, "img/sound/album-autoportrack.jpg", 7, 0, "Альбом, 46m of Experimental Jungle Jazz", AUTOPORTRACK_ALBUM_SHORTLINE, "", true, true, "sound", "https://andriibarmalii.bandcamp.com/album/autoportrack"));

const TIMELINE_LONGLINE = "";
const TIMELINE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-timeline", "Timeline", TIMELINE_LONGLINE, "img/sound/album-timeline.jpg", 7, 0, "Альбом, 53m of DnB IDM Ambient", TIMELINE_ALBUM_SHORTLINE, "", true, true, "sound", "https://kashtanrecords.bandcamp.com/album/timeline-lp"));

const MODERN_LONGLINE = "";
const MODERN_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-modern", "Modern", MODERN_LONGLINE, "img/sound/album-modern.jpg", 7, 0, "Платівка, 32m of IDM<br>Experimental Electro", MODERN_ALBUM_SHORTLINE, "", true, true, "sound", "https://progressive-future.bandcamp.com/album/modern"));

const SWEAT_LONGLINE = "";
const SWEAT_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-sweat", "Sweat", SWEAT_LONGLINE, "img/sound/album-sweat.jpg", 7, 0, "Альбом, 52m of Gabber Glitch IDM", SWEAT_ALBUM_SHORTLINE, "", true, true, "sound", "https://johnobject.bandcamp.com/album/heat"));

const PROGRESSIVE_FUTURE_1_LONGLINE = "";
const PROGRESSIVE_FUTURE_1_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-progressive-future-001", "#001", PROGRESSIVE_FUTURE_1_LONGLINE, "img/sound/album-progressive-future-001.jpg", 7, 0, "Альбом, 37m of Electro Techno IDM", PROGRESSIVE_FUTURE_1_ALBUM_SHORTLINE, "", true, true, "sound", "https://progressive-future.bandcamp.com/album/001"));

const VESELO_LONGLINE = "";
const VESELO_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-veselo", "Veselo", VESELO_LONGLINE, "img/sound/album-veselo.jpg", 8, 0, "Альбом, 59m of Electro Synth-pop EBM", VESELO_ALBUM_SHORTLINE, "", true, true, "sound", "https://pincet.bandcamp.com/album/veselo"));

const DIE_NAG_LONGLINE = "";
const DIE_NAG_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-die-nag", "Die Nag", DIE_NAG_LONGLINE, "img/sound/album-die-nag.jpg", 8, 0, "Альбом, 23m of Acid House Breakbeat", DIE_NAG_ALBUM_SHORTLINE, "", true, true, "sound", "https://animalsonpsychedelicsmusic.bandcamp.com/album/die-nag-ep"));

const RAINALICE_LONGLINE = "";
const RAINALICE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-rainalice", "Rainalice", RAINALICE_LONGLINE, "img/sound/album-rainalice.jpg", 8, 0, "Альбом, 56m of Acid Electro Breakbeat", RAINALICE_ALBUM_SHORTLINE, "", true, true, "sound", "https://kalaharioystercult.bandcamp.com/album/volodymyr-gnatenko-rainalice-oyster38"));

const KURS_VALUT_LONGLINE = "";
const KURS_VALUT_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-kurs-valut", "Kurs Valüt", KURS_VALUT_LONGLINE, "img/sound/album-kurs-valut.jpg", 9, 0, "Альбом, 35m of Synth-pop EBM<br>Post-punk", KURS_VALUT_ALBUM_SHORTLINE, "", true, true, "sound", "https://soundcloud.com/kursvalut/sets/kurs-valut-kurs-valut-neb035"));

const FOR_A_BRAVE_LONGLINE = "";
const FOR_A_BRAVE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-for-a-brave", "For A Brave", FOR_A_BRAVE_LONGLINE, "img/sound/album-for-a-brave.jpg", 9, 0, "Альбом, 24m of Acid Trance Techno", FOR_A_BRAVE_ALBUM_SHORTLINE, "", true, true, "sound", "https://soundcloud.com/trance-pandemic/tp001-komponente-kurilo-for-a-brave-ep"));


const PROMENI_LONGLINE = "";
const PROMENI_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
const PROMENI_IMG = `img/sound/album-promeni.jpg`;
LootArr.push(new DNELootCard("album-promeni", "PROMENI", PROMENI_LONGLINE, PROMENI_IMG, 6, 0, "Альбом, 42m of Experimental<br>Psychodelic Electronic", PROMENI_SHORTLINE, "", true, true, "sound", "https://kvitnu.bandcamp.com/album/promeni"));


const BLOOD_MOON_RISE_LONGLINE = "";
const BLOOD_MOON_RISE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-blood-moon-rise", "Blood Moon Rise", BLOOD_MOON_RISE_LONGLINE, "img/sound/album-blood-moon-rise.jpg", 9, 0, "Альбом, 45m of Psychodelic Doom Metal", BLOOD_MOON_RISE_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/8ZUlUq__ar4?si=Cw6INQOT-veX6426"));

const STRANGE_AND_ETERNAL_LONGLINE = "";
const STRANGE_AND_ETERNAL_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-strange-and-eternal", "Strange And Eternal", STRANGE_AND_ETERNAL_LONGLINE, "img/sound/album-strange-and-eternal.jpg", 8, 0, "Альбом, 45m of Dungeon Synth", STRANGE_AND_ETERNAL_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/xzj-1WE3P9M?si=5ns5GDMsMhQ-ICrL"));

const GILES_COREY_LONGLINE = "";
const GILES_COREY_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-giles-corey", "Giles Corey", GILES_COREY_LONGLINE, "img/sound/album-giles-corey.jpg", 7, 0, "Альбом, 56m of Experimental Drone", GILES_COREY_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/Mweu3JBu8bM?si=zImAU7v9Wrfov25z"));

const INFESTISSUMAM_LONGLINE = "";
const INFESTISSUMAM_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-infestissumam", "Infestissumam", INFESTISSUMAM_LONGLINE, "img/sound/album-infestissumam.jpg", 6, 0, "Альбом, 47m of Progressive Doom Metal", INFESTISSUMAM_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtube.com/playlist?list=PLixrJ9xPZTqfl7ujV4WiKsNxnKyiCjllN&si=n-8L_ODK6KsFqO7R"));

const ST_LP_LONGLINE = "";
const ST_LP_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-st-lp", "S/T LP", ST_LP_LONGLINE, "img/sound/album-st-lp.jpg", 7, 0, "Альбом, 32m of Dungeon Post-punk", ST_LP_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/QFvt2cNSOaM?si=OSiAtbwntJZlmf5F"));

const SILENT_HILL_2_LONGLINE = "";
const SILENT_HILL_2_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-silent-hill-2", "Silent Hill 2", SILENT_HILL_2_LONGLINE, "img/sound/album-silent-hill-2.jpg", 8, 0, "Альбом, 73m of Alternative Ambient", SILENT_HILL_2_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/QFvt2cNSOaM?si=OSiAtbwntJZlmf5F"));

const ACOUSTIC_CHURCH_SESSION_LONGLINE = "";
const ACOUSTIC_CHURCH_SESSION_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("demo-acoustic-church-session", "Jazmin<br>Bean`s<br>Acoustic Church Session", ACOUSTIC_CHURCH_SESSION_LONGLINE, "img/sound/demo-acoustic-church-session.jpg", 5, 0, "Альбом, 16m of Acoustic Horror Pop", ACOUSTIC_CHURCH_SESSION_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_liP6isp6OGc5_cWMzoltP09IKr01f-aDg&si=1_1jwFExyxseka-P"));

const NINE_ONE_ONE_LONGLINE = "";
const NINE_ONE_ONE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-nine-one-one", "911", NINE_ONE_ONE_LONGLINE, "img/sound/album-nine-one-one.jpg", 6, 0, "Альбом, 15m of Experimental<br>Industrial Hip-Hop", NINE_ONE_ONE_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_mAOre2IDt3uEkahDYosWDn6_4IbU1g5XQ&si=qyGr-IAAKIV4Sv1G"));

const FETCH_THE_BOLT_CUTTERS_LONGLINE = "";
const FETCH_THE_BOLT_CUTTERS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-fetch-the-bolt-cutters", "Fetch the <span style='white-space: nowrap'>Bolt Cutters</span>", FETCH_THE_BOLT_CUTTERS_LONGLINE, "img/sound/album-fetch-the-bolt-cutters.jpg", 7, 0, "Альбом, 52m of Singer-Songwriter<br>Progressive Pop", FETCH_THE_BOLT_CUTTERS_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_k-GHGUsLjvpuH7nLnGd5Cv_DdZC3Faxuo&si=5jtQYD9ro_9GAI8f"));

const HAPPINESS_LONGLINE = "";
const HAPPINESS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-happiness", "Happiness", HAPPINESS_LONGLINE, "img/sound/album-happiness.jpg", 6, 0, "Альбом, 44m of Synth-pop Electronic", HAPPINESS_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_kwpgtnqOGQQyEAVPRPp2IqsONf6ylqpUM&si=gQDs6i0UCGWCtozw"));

const ELECTRA_HEART_LONGLINE = "";
const ELECTRA_HEART_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-electra-heart", "Electra Heart", ELECTRA_HEART_LONGLINE, "img/sound/album-electra-heart.jpg", 9, 0, "Альбом, 47m of Singer-Songwriter Pop Bubblegum-Punk", ELECTRA_HEART_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_n_YNhIGazBfhuR45jiyVUiPj3LNpM6mHw&si=NMW5kbfhvbd-cjHr"));

const THE_FAMILY_JEWELS_LONGLINE = "";
const THE_FAMILY_JEWELS_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-the-family-jewels", "The Family Jewels", THE_FAMILY_JEWELS_LONGLINE, "img/sound/album-the-family-jewels.jpg", 7, 0, "Альбом, 44m of Alternative Indie<br>Synth-pop Bubblegum-Punk", THE_FAMILY_JEWELS_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_lIxs0bwVNdDGFdoE244H0b6xK4KQ8h3bY&si=UdA3Tji92G-3v-OL"));

const HOW_SAD_HOW_LOVELY_LONGLINE = "";
const HOW_SAD_HOW_LOVELY_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-how-sad-how-lovely", "How Sad,<br>How Lovely", HOW_SAD_HOW_LOVELY_LONGLINE, "img/sound/album-how-sad-how-lovely.jpg", 7, 0, "Альбом, 40m of Singer-Songwriter<br>Acoustic Folk", HOW_SAD_HOW_LOVELY_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_kcHlawM9coeKH722Wo1Z9PCCr0CD3e5VM&si=i3pC5HW5XFDBT7cu"));

const VIOLATOR_LONGLINE = "";
const VIOLATOR_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-violator", "Violator", VIOLATOR_LONGLINE, "img/sound/album-violator.jpg", 6, 0, "Альбом, 72m of Synth-pop<br>Alternative Rock", VIOLATOR_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_mdFMT_6jHeXEFAzkrbGszwqbrJQzYs2B4&si=3keXJWn7ga29aR7r"));

const ADRENALINE_LONGLINE = "";
const ADRENALINE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("vinyl-adrenaline", "Adrenaline", ADRENALINE_LONGLINE, "img/sound/vinyl-adrenaline.jpg", 7, 0, "Платівка, 47m of Nu Metal Alternative", ADRENALINE_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_mNszD2xAooshMxGL-Ph4NrIBbJAdQjQbo&si=zICJmGhY_tzv7yWY"));

const KHAAR_LONGLINE = "";
const KHAAR_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-khaar", "Khaar", KHAAR_LONGLINE, "img/sound/album-khaar.jpg", 9, 0, "Альбом, 28m of Post-punk Electro<br>Industrial Synthpunk", KHAAR_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_lSlOOZyCiCDSgcPba_pUQ6cIySOC9NrEI&si=8mswUAlfzXsN0g-4"));

const WARLORD_LONGLINE = "";
const WARLORD_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-warlord", "Warlord", WARLORD_LONGLINE, "img/sound/vinyl-warlord.jpg", 8, 0, "Платівка, 41m of Cloud Trap<br>Industrial Hip-Hop", WARLORD_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_lpHa33dFi2rPVPhVdc07eyzJ03MCxxPWc&si=B93GvlEluYkoRFfG"));

const RELAX_LONGLINE = "";
const RELAX_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-relax", "Relax", RELAX_LONGLINE, "img/sound/album-relax.jpg", 7, 0, "Альбом, 42m of Alternative Indie Rock", RELAX_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_lpx9zdaEtxZspWJpHnxI3_SYcEF52mDVA&si=iYcHmE-iNahv5Bti"));

const CREST_LONGLINE = "";
const CREST_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-crest", "Crest", CREST_LONGLINE, "img/sound/album-crest.jpg", 6, 0, "Альбом, 30m of Cloud Hip-Hop<br>Synth-pop", CREST_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_kF87Zvbu92YyUOjXCKJp43tIlblvh0Y0s&si=enobQQ_syQaXS9eM"));

const PORNOGRAPHY_LONGLINE = "";
const PORNOGRAPHY_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-pornography", "Pornography", PORNOGRAPHY_LONGLINE, "img/sound/album-pornography.jpg", 8, 0, "Альбом, 43m of Post-punk Alternative Gothic Rock", PORNOGRAPHY_ALBUM_SHORTLINE, "", true, true, "sound", "https://music.youtube.com/playlist?list=OLAK5uy_nq-_6NxAfIduzC4BUcPY8kTPNRq2-GqK4&si=Kszw_fP42WcpuYaM"));

const LOST_IN_TRANSIT_LONGLINE = "";
const LOST_IN_TRANSIT_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-lost-in-transit", "Lost In Transit", LOST_IN_TRANSIT_LONGLINE, "img/sound/album-lost-in-transit.jpg", 4, 0, "Альбом, 62m of Hi-Fi Electronic", LOST_IN_TRANSIT_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/qhcpoSxzphI"));

const GOTHAM_THE_BAD_LONGLINE = "";
const GOTHAM_THE_BAD_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-gotham-the-bad", "Gotham - The Bad", GOTHAM_THE_BAD_LONGLINE, "img/sound/album-gotham-the-bad.jpg", 8, 0, "Альбом, 62m of Trip-Hop Dark Ambient", GOTHAM_THE_BAD_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/BMmtJJQ6bHI"));

// Платівка VIRTUAL PRESENCE
//
//
const GOTHAM_THE_GOOD_LONGLINE = "";
const GOTHAM_THE_GOOD_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-gotham-the-good", "Gotham - The Good", GOTHAM_THE_GOOD_LONGLINE, "img/sound/album-gotham-the-good.jpg", 6, 0, "Альбом, 62m of Hip-Hop Trip-Hop Ambient", GOTHAM_THE_GOOD_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/n584P_LZuyk"));

// Платівка VIRTUAL PRESENCE
//
//
const ROCK_MACHINE_LONGLINE = "";
const ROCK_MACHINE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-rock-machine", "Rock Machine", ROCK_MACHINE_LONGLINE, "img/sound/album-rock-machine.jpg", 6, 0, "Альбом, 46m of Synth-Pop Indie Rock", ROCK_MACHINE_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/BKmpO6bg2Fs"));

// Платівка VIRTUAL PRESENCE
//
//
const VIRTUAL_PRESENCE_LONGLINE = "";
const VIRTUAL_PRESENCE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-virtual-presence", "VIRTUAL PRESENCE", VIRTUAL_PRESENCE_LONGLINE, "img/sound/album-virtual-presence.jpg", 4, 0, "Альбом, 18m of Dark Industrial", VIRTUAL_PRESENCE_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/HB0CLQVCRa8"));

// Платівка LE_HYPOTHESE
//
//
const LE_HYPOTHESE_LONGLINE = "";
const LE_HYPOTHESE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("demo-hypothese-grise", "L’hypothèse Grise", LE_HYPOTHESE_LONGLINE, "img/sound/demo-l-hypothese-grise.jpg", 9, 0, "Альбом, 60m of Progressive Ambient", LE_HYPOTHESE_ALBUM_SHORTLINE, "", true, true, "sound", "https://soundcloud.com/lesyndicatdesscorpions/lyl-june-lhypothese-grise-avec-le-syndicat-des-scorpions-10"));

// Платівка MYSTERE
//
//
const THE_SPIRAL_LONGLINE = "";
const THE_SPIRAL_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-spiral", "THE SPIRAL", THE_SPIRAL_LONGLINE, "img/sound/album-the-spiral.jpg", 8, 0, "Альбом, 32m of Experimental<br> Industrial Noise", THE_SPIRAL_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtube.com/playlist?list=OLAK5uy_nsnuCohrZAOicGtutjuTwFmeZXKd6lPSA&si=wv4N1l4vYkhfiWu4"));

// Платівка MYSTERE
//
//
const ANON_DATABASE_LONGLINE = "";
const ANON_DATABASE_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-anon-database", "THE ANON DATABASE", ANON_DATABASE_LONGLINE, "img/sound/album-anon-database.jpg", 6, 0, "Альбом, 34m of Downtempo<br>Experimental Ambient", ANON_DATABASE_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/wyUQi_Aq8RE?si=2cI1AKTVJ8dg1j6P"));

// Платівка MYSTERE
//
//
const THE_DROUGHT_ALBUM_LONGLINE = "";
const THE_DROUGHT_ALBUM_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-drought", "THE DROUGHT", THE_DROUGHT_ALBUM_LONGLINE, "img/sound/album-the-drought.jpg", 8, 0, "Альбом, 43m of Experimental<br>Industrial Noise", THE_DROUGHT_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/pwjZrbo6Hco?si=x_M4rHII7maMuGRy"));

// Платівка MYSTERE
//
//
const MYSTERE_VINYL_LONGLINE = "";
const MYSTERE_VINYL_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
LootArr.push(new DNELootCard("album-mystere", "MYSTERE", MYSTERE_VINYL_LONGLINE, "img/sound/album-mystere.jpg", 7, 900, "Альбом, 68m of Psychodelic Alternative Indie", MYSTERE_VINYL_SHORTLINE, "", true, true, "sound", "https://youtu.be/jTMSguDFlMI?si=HfSmT95DMNDRqe_u"));

// WEVAL

const WEVAL_VINYL_LONGLINE = "";
const WEVAL_VINYL_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
// const WEVAL_VINYL_SHORTLINE = `Поклади на будь-яку іншу карту, щоб помножити її на нуль, або на двійку, щоб підняти бонус до 20. Так, він буде множитись за жанр.`;
LootArr.push(new DNELootCard("vinyl-weval", `WEVAL`, WEVAL_VINYL_LONGLINE, "img/sound/vinyl-weval.jpg", 8, 2100, "Альбом, 50m of Hi-Fi IDM<br>Electronic", WEVAL_VINYL_SHORTLINE, "", true, true, "sound", "https://youtu.be/OeAO0CYcK7s"));

// DIMENSIONAL

// const DIMENSIONAL_ALBUM_LONGLINE = "";
// const DIMENSIONAL_ALBUM_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
// const DIMENSIONAL_ALBUM_SHORTLINE2 = `Поклади на будь-яку іншу карту, щоб помножити її на нуль, або на двійку, щоб підняти бонус до 20. Так, він буде множитись за жанр.`;
// LootArr.push(new DNELootCard("demo-dimensional", `DIMENSIONAL`, DIMENSIONAL_ALBUM_LONGLINE, "img/sound/album-dimensional.jpg", 8, 0, "Альбом, 35m of Industrial Dungeon Synthpunk", DIMENSIONAL_ALBUM_SHORTLINE, "", true, true, "sound", "https://youtu.be/HkImUUFadls"));

// INCURABLE
//
//
const INCURABLE_LONGLINE = "";
const INCURABLE_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
const INCURABLE_IMG = `img/sound/album-incurable.jpg`;

LootArr.push(new DNELootCard("album-incurable", "INCURABLE", INCURABLE_LONGLINE, INCURABLE_IMG, 2, 300, "Альбом, 34m of Industrial Synth", INCURABLE_SHORTLINE, "", true, true, "sound", "https://youtu.be/4pSb7784ImY"));

// BASEMENT_626
//
//
const BASEMENT_626_LONGLINE = "";
const BASEMENT_626_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
const BASEMENT_626_IMG = `img/sound/album-basement-626.jpg`;

LootArr.push(new DNELootCard("album-basement-626", "BASEMENT 626", BASEMENT_626_LONGLINE, BASEMENT_626_IMG, 6, 0, "Альбом, 90m of Ambient Psychodelic Rock", BASEMENT_626_SHORTLINE, "", true, true, "sound", "https://youtube.com/playlist?list=OLAK5uy_k5aw8AALXYSrh5gcu4P3ObGkklYrMM6gU&si=PGysWc2vPQ9cqaZM"));

// CREPUSCULAR
//
//
const CREPUSCULAR_LONGLINE = "";
const CREPUSCULAR_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
const CREPUSCULAR_IMG = `img/sound/vinyl-crepuscular.jpg`;

LootArr.push(new DNELootCard("vinyl-crepuscular", "CREPUSCULAR", CREPUSCULAR_LONGLINE, CREPUSCULAR_IMG, 4, 1200, "Платівка, 33m of Synthpunk Coldwave", CREPUSCULAR_SHORTLINE, "", true, true, "sound", "https://youtu.be/YokfutdK6Rs"));

// DRAINVOID
//
//
const DRAINVOID_LONGLINE = "";
const DRAINVOID_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
const DRAINVOID_IMG = `img/sound/vinyl-drainvoid.jpg`;

LootArr.push(new DNELootCard("vinyl-drainvoid", "DRAINVOID", DRAINVOID_LONGLINE, DRAINVOID_IMG, 5, 1000, "Платівка, 33m of Dungeon Synth<br>Coldwave", DRAINVOID_SHORTLINE, "", true, true, "sound", "https://youtu.be/H5WShWhQKdE"));

// DISCORDIAN_DISCO
//
//
const DISCORDIAN_DISCO_LONGLINE = "";
const DISCORDIAN_DISCO_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
const DISCORDIAN_DISCO_IMG = `img/sound/album-discordian-disco.jpg`;

LootArr.push(new DNELootCard("album-discordian-disco", "DISCORDIAN DISCO", DISCORDIAN_DISCO_LONGLINE, DISCORDIAN_DISCO_IMG, 6, 400, "Альбом, 40m of Synthpunk Coldwave", DISCORDIAN_DISCO_SHORTLINE, "", true, true, "sound", "https://youtu.be/GyK4OiPMW30"));

// NEW_WAVE_OF_ENTROPY
//
//
const NEW_WAVE_OF_ENTROPY_LONGLINE = "";
const NEW_WAVE_OF_ENTROPY_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
const NEW_WAVE_OF_ENTROPY_IMG = `img/sound/album-a-new-wave-of-entropy.jpg`;

LootArr.push(new DNELootCard("album-a-new-wave-of-entropy", "A NEW WAVE OF ENTROPY", NEW_WAVE_OF_ENTROPY_LONGLINE, NEW_WAVE_OF_ENTROPY_IMG, 6, 300, "Альбом, 40m of Dark Industrial Noise", NEW_WAVE_OF_ENTROPY_SHORTLINE, "", true, true, "sound", "https://youtu.be/xLN-gkKj7CQ"));

// EIDETIC
//
//
const EIDETIC_LONGLINE = "";
const EIDETIC_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
const EIDETIC_IMG = `img/sound/album-eidetic.jpg`;

LootArr.push(new DNELootCard("album-eidetic", "EIDETIC", EIDETIC_LONGLINE, EIDETIC_IMG, 6, 500, "Альбом, 42m of Synthpunk Coldwave", EIDETIC_SHORTLINE, "", true, true, "sound", "https://youtu.be/CaBhgUzPlko"));

// THE_BODY_AS_A_CONSTRUCT
//
//
const THE_BODY_AS_A_CONSTRUCT_LONGLINE = "";
const THE_BODY_AS_A_CONSTRUCT_SHORTLINE = ``;
const THE_BODY_AS_A_CONSTRUCT_IMG = `img/sound/album-the-body-as-a-construct.jpg`;

LootArr.push(new DNELootCard("album-the-body-as-a-construct", "THE BODY AS A CONSTRUCT", THE_BODY_AS_A_CONSTRUCT_LONGLINE, THE_BODY_AS_A_CONSTRUCT_IMG, 5, 200, "Альбом, 27m of Industrial Coldwave EBM", THE_BODY_AS_A_CONSTRUCT_SHORTLINE, "", true, true, "sound", "https://youtu.be/rv4jUjdNUMw"));

// VISCERAL
//
//
const VISCERAL_LONGLINE = "";
const VISCERAL_SHORTLINE = `${STRINGS.VINYL_LONGLINE}`;
const VISCERAL_IMG = `img/sound/vinyl-visceral.jpg`;

LootArr.push(new DNELootCard("vinyl-visceral", "VISCERAL", VISCERAL_LONGLINE, VISCERAL_IMG, 4, 1000, "Платівка, 32m of EBM Coldwave<br>Industrial", VISCERAL_SHORTLINE, "", true, true, "sound", "https://youtu.be/Yp-a2bBVfNc"));

// DYING_THE_DREAM
//
//
const DYING_THE_DREAM_LONGLINE = "";
const DYING_THE_DREAM_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
const DYING_THE_DREAM_IMG = `img/sound/album-dying-the-dream.jpg`;

LootArr.push(new DNELootCard("album-dying-the-dream", "DYING THE DREAM", DYING_THE_DREAM_LONGLINE, DYING_THE_DREAM_IMG, 3, 400, "Альбом, 32m of Dark Ambient Dungeon Synth", DYING_THE_DREAM_SHORTLINE, "", true, true, "sound", "https://youtu.be/ZMWg0Odp8qY"));

// GAME_OVER
//
//
const GAME_OVER_LONGLINE = "";
const GAME_OVER_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
const GAME_OVER_IMG = `img/sound/album-game-over.jpg`;

LootArr.push(new DNELootCard("album-game-over", "GAME OVER", GAME_OVER_LONGLINE, GAME_OVER_IMG, 2, 300, "Альбом, 16m of Electro Industrial EBM", GAME_OVER_SHORTLINE, "", true, true, "sound", "https://youtu.be/HdCl_6Ksu2Y"));

// BLOODBOUND
//
//
const BLOODBOUND_LONGLINE = "";
const BLOODBOUND_SHORTLINE = `${STRINGS.ALBUM_LONGLINE}`;
const BLOODBOUND_IMG = `img/sound/album-bloodbound.jpg`;

LootArr.push(new DNELootCard("album-bloodbound", "BLOODBOUND", BLOODBOUND_LONGLINE, BLOODBOUND_IMG, 8, 0, "Альбом, 47m of Dark Electro Coldwave", BLOODBOUND_SHORTLINE, "", true, true, "sound", "https://youtu.be/nZyQIohZEis?si=rDCZ03LYsjDJ4bDx"));

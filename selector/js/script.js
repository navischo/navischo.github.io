const ARTICLE_DATA = [
    {
        title: "Mechoulam, R., et al. (2002)",
        descr: "Каннабідіол (CBD) - це один з основних активних складників коноплі. Він не має психоактивних ефектів, характерних для тетрагідроканабінолу (ТГК). CBD демонструє широкий спектр фармакологічних дій, включаючи антиоксидантні, протизапальні та нейропротекторні властивості.",
        author: ""
    },
    {
        title: "Pertwee, R. G. (2006)",
        descr: "Каннабідіол (CBD) - це непсихоактивний компонент коноплі, який має різноманітні терапевтичні властивості. Він вивчається як потенційний засіб для лікування різних захворювань, включаючи епілепсію, тривожні розлади та хронічний біль.",
        author: "(*British Journal of Pharmacology, 147*(S1), S163-S171)"
    },
    {
        title: "Zuardi, A. W., et al. (2017)",
        descr: "Каннабідіол (CBD) вперше був ідентифікований і структурно охарактеризований у 1940 році. Його властивості почали детально вивчатися лише в 1960-х роках, коли були відкриті його потенційні терапевтичні застосування.",
        author: "(*Current Pharmaceutical Design, 23*(34), 5132-5140)"
    },
    {
        title: "Russo, E. B. (2011)",
        descr: "Каннабідіол був вперше виявлений у 1940 році хіміком Роджером Адамсом та його командою з Університету Іллінойсу. Пізніше, у 1960-х роках, ізраїльський вчений Рафаель Мешулам та його колеги визначили хімічну структуру CBD і дослідили його біологічні властивості.",
        author: "(*British Journal of Pharmacology, 163*(7), 1344-1364)"
    },
    {
        title: "Devinsky, O., et al. (2016)",
        descr: "Відкрите клінічне дослідження показало, що CBD може бути ефективним у лікуванні пацієнтів з епілепсією, особливо у випадках стійких до лікування. Це підтверджує потенціал CBD як альтернативи традиційним методам лікування неврологічних захворювань.",
        author: "(*The Lancet Neurology, 15*(3), 270-278)"
    },
    {
        title: "Blessing, E. M., et al. (2015)",
        descr: "Дослідження показує, що CBD може бути ефективним засобом для лікування різних тривожних розладів, зокрема соціальної тривожності. Його механізм дії включає взаємодію з серотоніновими рецепторами.",
        author: "(*Neurotherapeutics, 12*(4), 825-836)"
    },
    {
        title: "Hurd, Y. L., et al. (2015)",
        descr: "Каннабідіол (CBD) показав ефективність\n" +
            "у лікуванні залежності від опіоїдів, допомагаючи зменшити ризик рецидиву.\n" +
            "Це відкриває нові можливості\n" +
            "для використання CBD у програмах підтримки здоров'я та відновлення.",
        author: "(*Neurotherapeutics, 12*(4), 807-815)"
    },
    {
        title: "Russo, E. B. (2011)",
        descr: "Канабіноїди, такі як CBC, CBG, CBDA, CBDV\n" +
            "та CBN, можуть діяти синергічно з CBD, посилюючи його терапевтичні властивості.\n" +
            "Це явище відоме як \"ефект антуражу\", коли різні компоненти коноплі взаємодіють, покращуючи загальний лікувальний ефект.",
        author: "(*British Journal of Pharmacology, 163*(7), 1344-1364)"
    },
    {
        title: "Iffland, K., & Grotenhermen, F. (2017)",
        descr: "Огляд доводить, що поєднання CBD з іншими канабіноїдами, такими як CBC та CBG, може покращувати лікувальний ефект завдяки їх різноманітним властивостям, таким як протизапальні, знеболюючі та нейропротекторні.",
        author: "(*Cannabis and Cannabinoid Research, 2*(1), 139-154)"
    },
    {
        title: "Russo, E. B., & Marcu, J. P. (2017)",
        descr: "Поєднання CBD з іншими канабіноїдами, такими як CBG, CBN та CBDA, може посилювати його ефекти у лікуванні болю, запалення, тривожності та інших станів.\n" +
            "Це підкріплюється різними механізмами дії,\n" +
            "що доповнюють один одного.",
        author: "(*The Journal of Pain, 18*(6), 681-691)"
    },
    {
        title: "Iffland, K., & Grotenhermen, F. (2017)",
        descr: "Вживання CBD у формі масла є однією\n" +
            "з найпоширеніших форм введення. Дослідження показують, що масло CBD може бути ефективним для лікування тривожних розладів, хронічного болю та епілепсії. Рекомендовані дози можуть варіюватися від 10 до 100 мг на день, залежно від індивідуальних потреб та симптомів.",
        author: "(*Cannabis and Cannabinoid Research, 2*(1), 139-154)"
    },
    {
        title: "Blessing, E. M., et al. (2015)",
        descr: "Масло CBD рекомендується для пацієнтів\n" +
            "із тривожними розладами. Його можна приймати перорально, починаючи з низьких доз і поступово збільшуючи до досягнення терапевтичного ефекту. Оптимальна доза\n" +
            "для більшості пацієнтів становить 25-75 мг\n" +
            "на день.",
        author: "(*Neurotherapeutics, 12*(4), 825-836)"
    },
    {
        title: "Huestis, M. A. (2007)",
        descr: "Інгаляційний шлях введення CBD\n" +
            "є ефективним для швидкого досягнення терапевтичних рівнів у крові. Використання інгаляторів дозволяє уникнути першого проходження через печінку, забезпечуючи швидкий початок дії. Рекомендовані дози варіюються від 2 до 20 мг на інгаляцію.",
        author: "(*Chemistry & Biodiversity, 4*(8), 1770-1804)"
    },
    {
        title: "Russo, E. B. (2011)",
        descr: "Інгаляційні форми CBD рекомендуються\n" +
            "для пацієнтів з гострими станами, такими як тривожні атаки або сильний біль. Інгаляційний шлях дозволяє швидко доставити активну речовину до мозку, що забезпечує швидке полегшення симптомів.",
        author: "(*British Journal of Pharmacology, 163*(7), 1344-1364)"
    },
    {
        title: "Spindle, T. R., et al. (2019)",
        descr: "Інгаляція CBD може бути ефективною\n" +
            "для лікування ряду станів, включаючи тривожність і хронічний біль. Використання інгаляторів дозволяє контролювати дозування та швидкість введення, що забезпечує гнучкість у терапії.",
        author: "(*Journal of the American Medical Association, 321*(22), 2242-2254)"
    },
    {
        title: "Neumeister, A. (2013)",
        descr: "CBD демонструє перспективи у лікуванні симптомів ПТСР у ветеранів, знижуючи тривожність і покращуючи якість сну. Дослідження підкреслюють здатність CBD модулювати реакції страху і зменшувати нічні кошмари та флешбеки.",
        author: "(Biological Psychiatry, 74(5), 403-410)"
    },
    {
        title: "Blessing, E. M. et al. (2015)",
        descr: "CBD значно знижує симптоми тривожності\n" +
            "та гіпервозбудження у пацієнтів з ПТСР, включаючи ветеранів. Його вплив\n" +
            "на ендоканабіноїдну систему допомагає покращити емоційну регуляцію та знизити реакції на стрес.",
        author: "(Neurotherapeutics, 12(4), 825-836)"
    },
    {
        title: "Elms, L. et al. (2019)",
        descr: "Дослідження показують, що CBD може бути ефективним у управлінні симптомами ПТСР, такими як тривожність та порушення сну, особливо серед ветеранів. CBD сприяє згасанню негативних спогадів та зменшує негативні емоційні впливи.",
        author: "(Journal of Alternative and Complementary Medicine, 25(4), 392-397)"
    }
];
const articleMarkup = (title, descr, author) => `
<div class="about__item">
    <h3 class="about__title">${title}</h3>
    <p class="about__descr">
        ${descr}
        <b class="about__author">${author}</b>
    </p>
</div>
`;

const headerNode = document.querySelector("#header");
const sidebarBtn = document.querySelector("#sidebar-btn");
const closeSidebarBtns = document.querySelectorAll(".js-close-sidebar");
if (sidebarBtn) {
    sidebarBtn.addEventListener("click", () => {
        headerNode.classList.toggle("js-sidebar-open");
    });
    closeSidebarBtns.forEach((closeSidebarBtn) => {
        closeSidebarBtn.addEventListener("click", () => {
            headerNode.classList.remove("js-sidebar-open");
        });
    })
}

const chunk = (arr, size) =>
    Array.from({ length: Math.ceil(arr.length / size) }, (v, i) =>
        arr.slice(i * size, i * size + size)
    );

const initArticle = () => {
    const body = document.querySelector("body");
    const isDesktop = body.offsetWidth >= 992;
    const container = document.querySelector(".swiper-article");
    const wrapper = document.createElement("div");
    wrapper.classList.add("swiper-wrapper");
    if (isDesktop) {
        const chunks = chunk(ARTICLE_DATA, 6);
        console.log(chunks);
        chunks.forEach((dataChunk) => {
            const slideNode = document.createElement("div");
            slideNode.classList.add("swiper-slide");
            const articleList = document.createElement("div");
            articleList.classList.add("about__list");
            dataChunk.forEach((data) => {
                articleList.innerHTML = articleList.innerHTML + articleMarkup(data.title, data.descr, data.author);
            });
            slideNode.appendChild(articleList);
            wrapper.appendChild(slideNode);
        });
    } else {
        ARTICLE_DATA.forEach((data) => {
            const slideNode = document.createElement("div");
            slideNode.classList.add("swiper-slide");
            slideNode.innerHTML = articleMarkup(data.title, data.descr, data.author);
            wrapper.appendChild(slideNode);
        });
    }
    container.appendChild(wrapper);

    const swiper = new Swiper('.swiper-article', {
        loop: true,
        pagination: {
            el: '.swiper-pagination',
        },
    });

    if (isDesktop) {
        const nextBtn = document.querySelector("#swiper-next");
        nextBtn.addEventListener("click", () => {
            swiper.slideNext();
        });
    }
}

initArticle();

const INSTRUCTION_NAMES = ["INSTRUCTION_OIL_5.pdf", "INSTRUCTION_OIL_10.pdf", "INSTRUCTION_OIL_25.pdf"];
const instructionLink = document.querySelector(".js-oil-instruction");
const percentNodes = document.querySelectorAll(".js-oil-percent");
const swiperProduct = new Swiper('.swiper-product', {
    navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
    },
});
const updProduct = () => {
    percentNodes.forEach((percentNode) => {
        percentNode.classList.remove("js-current");
    });
    percentNodes[swiperProduct.activeIndex].classList.add("js-current");
    instructionLink.setAttribute("href", `pdf/${INSTRUCTION_NAMES[swiperProduct.activeIndex]}`);
}


swiperProduct.on('slideChange', function () {
    updProduct();
    console.log('slide changed', swiperProduct.activeIndex);
});

percentNodes.forEach((percentNode, i) => {
    percentNode.addEventListener("click", () => {
        swiperProduct.slideTo(i, 500);
        updProduct();
    });
});

const modalNode = document.querySelector(".js-modal");
const closeModalBtns = document.querySelectorAll(".js-close-modal");

closeModalBtns.forEach((closeModalBtn) => {
    closeModalBtn.addEventListener("click", () => {
        modalNode.classList.remove("js-open");
    });
});

document.addEventListener("keydown", (e) => {
    if (e.key === "1") {
        modalNode.classList.add("js-open");
    }
});


(function () {
  "use strict";

  const STORY_FILES = [
    "data/story/meta.json",
    "data/story/chapter1.json",
    "data/story/chapter2.json",
    "data/story/chapter3.json",
    "data/story/chapter4.json",
    "data/story/chapter5.json",
    "data/story/chapter6.json",
    "data/story/sides.json",
    "data/story/interludes.json",
  ];

  const state = {
    ready: false,
    meta: null,
    nodes: {},
    error: "",
  };

  function freshProgress() {
    return {
      node: "",
      flags: {},
      bond: 2,
      journal: [],
      ending: "",
      partnerKey: "",
      seenBridge: "",
      chapter: 1,
    };
  }

  function progressOf(collection) {
    if (!collection.story || typeof collection.story !== "object") collection.story = freshProgress();
    const story = collection.story;
    story.flags = story.flags && typeof story.flags === "object" ? story.flags : {};
    story.journal = Array.isArray(story.journal) ? story.journal.slice(-40) : [];
    story.bond = Math.max(0, Math.min(10, Number(story.bond) || 0));
    story.node = typeof story.node === "string" ? story.node : "";
    story.ending = typeof story.ending === "string" ? story.ending : "";
    story.partnerKey = typeof story.partnerKey === "string" ? story.partnerKey : "";
    story.seenBridge = typeof story.seenBridge === "string" ? story.seenBridge : "";
    story.chapter = Math.max(1, Number(story.chapter) || 1);
    return story;
  }

  async function load() {
    const parts = await Promise.all(STORY_FILES.map(async (path) => {
      const response = await fetch(path);
      if (!response.ok) throw new Error("Could not load " + path);
      return response.json();
    }));
    state.meta = parts[0];
    state.nodes = {};
    parts.slice(1).forEach((part) => {
      Object.keys(part.nodes || {}).forEach((id) => {
        state.nodes[id] = part.nodes[id];
      });
    });
    state.ready = true;
    return state;
  }

  function fill(text, ctx) {
    const partner = ctx.partnerName || "your partner";
    return String(text || "")
      .replaceAll("{partner}", partner)
      .replaceAll("{stage}", ctx.stageLabel || "")
      .replaceAll("{personality}", ctx.personalityName || "");
  }

  function stageOrder(stage) {
    return { egg: 0, baby: 1, rookie: 2, champion: 3, ultimate: 4 }[stage] || 0;
  }

  function meets(require, ctx, story) {
    if (!require) return true;
    if (require.flag && !story.flags[require.flag]) return false;
    if (require.notFlag && story.flags[require.notFlag]) return false;
    if (require.minBond != null && story.bond < require.minBond) return false;
    if (require.minHappiness != null && (ctx.happiness || 0) < require.minHappiness) return false;
    if (require.minDiscipline != null && (ctx.discipline || 0) < require.minDiscipline) return false;
    if (require.minStage && stageOrder(ctx.stage) < stageOrder(require.minStage)) return false;
    if (require.maxStage && stageOrder(ctx.stage) > stageOrder(require.maxStage)) return false;
    if (require.personality && ctx.personality !== require.personality) return false;
    return true;
  }

  function partnerLine(node, ctx) {
    if (!node.partner) return "";
    if (typeof node.partner === "string") return fill(node.partner, ctx);
    const line = node.partner[ctx.personality] || node.partner.curious || "";
    return fill(line, ctx);
  }

  function remember(story, node, ctx) {
    if (!node || node.hub) return;
    const line = fill(node.text, ctx).split("\n")[0];
    if (!line) return;
    const entry = `${node.speaker || "Note"}: ${line}`;
    if (story.journal[story.journal.length - 1] !== entry) story.journal.push(entry);
    if (story.journal.length > 40) story.journal = story.journal.slice(-40);
  }

  function applyEffects(node, ctx, story) {
    if (!node) return;
    if (node.set) Object.keys(node.set).forEach((key) => { story.flags[key] = node.set[key]; });
    if (node.bond) story.bond = Math.max(0, Math.min(10, story.bond + node.bond));
    if (node.chapter) story.chapter = Math.max(story.chapter, node.chapter);
    if (node.ending) story.ending = node.ending;
    if (node.reward && ctx.applyReward) ctx.applyReward(node.reward);
  }

  function currentNode(story) {
    const id = story.node || (state.meta && state.meta.start) || "";
    return state.nodes[id] || null;
  }

  function visibleChoices(node, ctx, story) {
    return (node.choices || []).filter((choice) => !choice.require || meets(choice.require, ctx, story) || choice.showLocked);
  }

  window.VPET_STORY = {
    load,
    freshProgress,
    progressOf,
    isReady: () => state.ready,
    meta: () => state.meta,
    nodeCount: () => Object.keys(state.nodes).length,
    fill,
    partnerLine,
    meets,
    currentNode,
    visibleChoices,
    remember,
    applyEffects,
    startNode() {
      return (state.meta && state.meta.start) || "";
    },
  };
})();

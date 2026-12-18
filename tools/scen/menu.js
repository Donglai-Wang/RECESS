module.exports = async ({ page, ev, shot, wait }) => {
  await wait(2500); await shot('m_attract');
  await ev(() => RECESS_DEBUG.dismissAttract()); await wait(1500); await shot('m_menu');
};

export function SettingsPage({ email, synced, onSignOut }: { email?: string; synced: boolean; onSignOut: () => void }) {
  return (
    <div className="page settings">
      <h1 className="tool-title">设置</h1>

      <section className="block">
        <h2>账号</h2>
        <p className="settings-row">{email ?? '本机预览（未登录）'}</p>
        <button type="button" className="btn" onClick={onSignOut}>退出登录</button>
      </section>

      <section className="block">
        <h2>数据</h2>
        <p className="settings-row">命主的资料跟着账号存在云端，手机和电脑上都能看到。</p>
        <p className="settings-row">{synced ? '现在的改动都已存到云端。' : '有改动还没存到云端，联网后会自动补上。导航上「设置」的小红点就是这个意思。'}</p>
        <p className="settings-row">塔罗抽的牌、奇门选的时间只留在这次打开的页面里，关掉 app 就清空，不存云端。</p>
      </section>

      <section className="block">
        <h2>外观</h2>
        <p className="settings-row">白天和夜间配色跟着手机或电脑的系统设置自动切换。</p>
      </section>
    </div>
  );
}

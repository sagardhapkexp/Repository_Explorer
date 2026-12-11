/**
 * Info Panel / Detail Editor visibility helpers for Repository Explorer.
 *
 * ChangeId : 2026-12-11-11-40-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Extracted from RepositoryExpPage facade (info/detail visibility)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */

module.exports = {
  /**
   * Info Panel action toolbar currently shown (project or record).
   * Project → .tsIntroActionsToolbar; record/package → .tsIntroDetailedEditorActionToolBar.
   */
  async getVisibleInfoPanelToolbar() {
    if (await this.projectInfoPanelToolbar.isVisible().catch(() => false)) {
      return this.projectInfoPanelToolbar;
    }
    if (await this.recordInfoPanelToolbar.isVisible().catch(() => false)) {
      return this.recordInfoPanelToolbar;
    }
    return null;
  },

  /**
   * True when New/Edit/Configure-style Info Panel actions are visible.
   */
  async isInfoPanelVisible() {
    return !!(await this.getVisibleInfoPanelToolbar());
  },

  /**
   * True when Detail Editor form body is shown (not the Info Panel toolbar alone).
   * On Project / Project Group this must be false (TC-210305).
   */
  async isDetailEditorVisible() {
    return this.detailEditorFieldArea
      .filter({ visible: true })
      .first()
      .isVisible()
      .catch(() => false);
  },

  /**
   * True when Package Properties section header is visible inside Detail Editor.
   */
  async isPackagePropertiesVisible() {
    return this.packagePropertiesHeader
      .filter({ visible: true })
      .first()
      .isVisible()
      .catch(() => false);
  },
};

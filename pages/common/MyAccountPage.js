/**
 * Header My Account popup — logout and current user display.
 */
class MyAccountPage {
  constructor(page) {
    this.page = page;
    this.myAccountButton = page.locator('.tsIntroMyAccount');
    this.userNameElement = page.locator(
      ".tsUserPopupDialogUserName [data-ref='inputEl']",
    );
    this.logoutButton = page
      .locator('.tsUserPopupMenuOverCls')
      .filter({ hasText: 'Logout' });
  }

  async getLoggedInUser() {
    await this.myAccountButton.click();
    await this.userNameElement.waitFor({ state: 'visible' });
    return (await this.userNameElement.innerText()).trim();
  }

  async logout() {
    await this.myAccountButton.click();
    await this.logoutButton.click();
  }
}

module.exports = { MyAccountPage };

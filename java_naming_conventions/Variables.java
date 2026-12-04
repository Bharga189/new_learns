/**
 * Java Variable/Field Naming Convention: lowerCamelCase
 * Rules: first letter lowercase, each subsequent word uppercase, boolean vars start with "is/has/can"
 */
package com.example.naming.conventions;

/** Represents a user account with various attributes. */
class UserAccount {
    private int userId;
    private String userEmail;
    private String firstName;
    private String lastName;
    private String dateOfBirth;
    private boolean isActive;
    private long registrationTime;
    private long lastLoginTime;
    private long accountCreated;
    private String password;
    private String displayName;
    private String profilePictureUrl;
    private String accountType;

    public UserAccount(int userId, String userEmail, String firstName,
                       String lastName, String dateOfBirth, boolean isActive) {
        this.userId = userId;
        this.userEmail = userEmail;
        this.firstName = firstName;
        this.lastName = lastName;
        this.dateOfBirth = dateOfBirth;
        this.isActive = isActive;
        this.registrationTime = System.currentTimeMillis();
        this.lastLoginTime = 0;
        this.accountCreated = this.registrationTime;
        this.password = "temporary";
        this.displayName = firstName + " " + lastName;
        this.profilePictureUrl = "";
        this.accountType = "standard";
    }

    public int getUserId() {
        return userId;
    }

    public void setUserId(int newId) {
        this.userId = newId;
    }

    public String getUserEmail() {
        return userEmail;
    }

    public void setUserEmail(String newEmail) {
        this.userEmail = newEmail;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String newFirstName) {
        this.firstName = newFirstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String newLastName) {
        this.lastName = newLastName;
    }

    public String getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(String newDateOfBirth) {
        this.dateOfBirth = newDateOfBirth;
    }

    public boolean isActive() {
        return isActive;
    }

    public void setActive(boolean active) {
        isActive = active;
    }

    public long getRegistrationTime() {
        return registrationTime;
    }

    public long getLastLoginTime() {
        return lastLoginTime;
    }

    public long getAccountCreated() {
        return accountCreated;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String newDisplayName) {
        this.displayName = newDisplayName;
    }

    public String getProfilePictureUrl() {
        return profilePictureUrl;
    }

    public void setProfilePictureUrl(String newProfilePictureUrl) {
        this.profilePictureUrl = newProfilePictureUrl;
    }

    public String getAccountType() {
        return accountType;
    }

    public void setAccountType(String newAccountType) {
        this.accountType = newAccountType;
    }

    @Override
    public String toString() {
        return String.format(
            "UserAccount{userId=%d, name='%s', email='%s', active=%b}",
            userId, firstName + " " + lastName, userEmail, isActive);
    }
}
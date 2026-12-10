### View Master Fields for Links - [CLLG-491770]
### Verify that all Master Fields for the links are displayed in the Link Type Field Editor. - [TC-
### 514647]
Step No. 
Action Test Data Expected Result
1. Log in to the TopTeam Web application with
a user that has System Administrator
privileges.
The user is logged in successfully and can access administr
configuration areas.
2. Navigate to the Link type field editor. The Link type field editor opens successfully.
3. View the list of fields shown for links in the
editor.
The system displays the master list of fields for links.
You can use the following query to verify list of fields av
SELECT ECL_LABEL AS [Field Caption]
FROM UNF_ECL
WHERE ECL_TBL_IND = 'SAT'
AND ECL_SYSHIDDEN = 'N'
ORDER BY
ECL_SYSTEM ASC,
ECL_LABEL ASC;
4. Review the displayed link fields and their
properties.
The user can view the properties of the link master fields and
available for customization.
5. Observe whehther the fields
with ECL_SYSHIDDEN = "Y" is visible on
the UI
System will not show any hidden fields in the UI - Use follow
the hidden fields -
SELECT ECL_LABEL AS [Field Caption], ECL_SYSHIDDEN
FROM UNF_ECL
WHERE ECL_TBL_IND = 'SAT' AND ECL_SYSHIDDEN =
ORDER BY
ECL_SYSTEM ASC,
ECL_LABEL ASC;

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 2 of 67
### Verify that master fields configuration of record are loaded in the link field editor. - [TC-
### 514648]
Step No. 
Action Test Data Expected Result
1. • Navigate to the Link type field editor.
• Review the list of master fields available in
the Link type field editor.
• The Link type field editor opens and system selects "Define Field
by default.
• System lists all the fields relevant to link configuration only.
2. Compare the displayed fields with record-
type master fields ensure that record fields
are not listed in the link editor.
Fields belonging to record types are not shown in the link field editor.
### Create a Master Field for Links - [CLLG-491769]
### Verify that user can create a master field for link type. - [TC-491609]
Step No. 
Action Test Data Expected Result
1. Navigate to Administration >
Configure Traceability Link Schema
> Configure Link Type Fields
Configure Link Type
Fields page is displayed
2. Click 'Define Fields' tab and then
'New Field' button
Field creation dialog
appears with list of
available field types
3. Select 'Text' from the field type
options
Text field type is selected
4. Enter field name and caption in the
form
Field name and caption
are entered successfully
5. Click 'Save' button to create the Text master field is

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 3 of 67
master field created successfully and
appears in the fields list
### Verify that field caption enforces uniqueness, character restrictions, and length validation
### - [TC-488460]
Step No. 
Action Test Data Expected Result
1. • Navigate to the Field Creation Editor.
• Select the Field Type.
• Enter a valid caption (e.g., TestField)
and save the field successfully.
The system will create a new field.
2. CASE 1# - Duplicate Caption Validation
• Click on Create New Field again
• Enter the same caption used earlier
(TestField)
• Click Save
• System will not allow duplicate caption and
shows validation message.
• Ensure the message is grammatically correct &
usable.
3. Case 2# - Special Character Validation
• Click on Create New Field
• Enter caption with special characters:
• Test/Field (also try: \ : * ? " <
> |)
• Click Save
1. Test\Field
2. Test:Field
Test*Field
3. TestField?
4. "TestField"
5. <Test FIeld>
6. Test|Field
• System restricts special characters and shows
validation message
• Ensure the message is grammatically correct &
usable.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 4 of 67
4. CASE 3# - Length Validation
• Click on Create New Field
• Enter caption with more than 65
characters
• Click Save
ThisIsAVeryLon
gFieldNameExcee
dingLimitf
• System does not allow caption length greater
than 65 characters and show a proper message.
• Ensure the message is grammatically correct &
usable.
5. 3.1 - Enter 65 Character and Save it. System allow to create a new field with the exact 65
characters
6. 3.2 - Enter 64 Character and Save the
Record.
System allow to create a new field having less than 64
characters.
7. 3.3 - Enter 0 Character and Save the Record. System will not allow to create a new field and show a
proper message.
8. 3.4 - Enter 1 Character and Save the Record. System will allow to create a new field.
### Verify the creation of all field types for the Link - [TC-514702]
Step No. 
Action Test Data Expected Result
1. PreCondition -
• System Administrator is landed on the
field creation editor.
2. • Click on New Field
• Select any field type e.g Text
• Enter valid caption and define size.
• Save the field
Master Text Field will be created successfully without any
error.
3. Execute this Query on the DB -
SELECT TOP (1)
ECL_LABEL AS [Field Label],
It will show the DB record for field that you just created.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 5 of 67
ECL_DB_COL_NAME AS [DB Column],
ECL_FIELD_KIND AS [Kind],
ECL_DB_DATA_TYPE AS [DB Type],
ECL_DB_DATA_SIZE AS [Size],
ECL_TMSTMP AS [Last Updated On],
ECL_CRT_BY_USR_NAME AS [Created By],
ECL_ID AS [Field Id]
FROM dbo.UNF_ECL
WHERE ECL_TBL_IND = 'SAT'
ORDER BY ECL_TMSTMP DESC, ECL_ID DESC;
4. Verify creation of following types of fields -
• Text
• Large Text
• Rich Text
• Date and Time
• Date Only
• Time Only
• Number Decimal
• True/False
• User
• List Multi-Value
• Calculated Field
• Fields for all the type will be successfully
created without any issues.
• Execute the query provided in the second
step of the test case to verify every single
field creation in the DB. [It will show last
created field for link type only]
### Verify NOT-ALLOWED field types cannot be created as master fields for link types (FEAT-
### 25901) - [TC-491610]
Step No. 
Action Test Data Expected Result
1. Navigate to Administration >
Configure Traceability Link Schema
> Configure Link Type Fields
Configure Link Type
Fields page is displayed
2. Click 'Define Fields' tab and then Field creation dialog

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 6 of 67
'New Field' button appears showing all field
type options
3. Verify that field types not in the
allowed list are either disabled or not
visible
Only allowed field types
• Text, Large Text,
• Rich Text,
• True/False,
• List,
• Multi-Value,
• Date, Date/Time,
Time Only,
• Numeric,
• Decimal,
• User,
• Calculated
Fields are available for
selection only.
4. Attempt to access disallowed field
types through any method
Disallowed field types
cannot be selected or
created as master fields
fields like ,
• Link Record Type
Field,
• Project Team
Member Fields,
• Referential Field
• Project Field
are not available for the
creation of fields for the
link type.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 7 of 67
### Edit Properties of a Master Field for Links ### [STORY-27637] - [CLLG-491771]
### Verify that user can edit the Usage Hint of a master field for links - [TC-491615]
Step No. 
Action Test Data Expected Result
1. CASE 1 - Editing Useage HInt in
Master FIeld
2. Opens an existing master field for links and
edits the Usage Hint field with new some
descriptive text.
The Usage Hint field accepts the new text without restriction.
3. Saves the change. 
• The system saves the updated Usage Hint successfully.
• The new value is reflected when the field is viewed.
4. CASE 2 - Editing Usage HInt in
System FIeld
5. Select any system field available for
the link and try to edit its usage hint
• The system allows to updated Usage Hint successfully.
• The new value is reflected when the field is viewed.
• ECL_ALLOW_MODIFY_PROPERTIES restriction does NOT apply
to Usage Hint and user can edit it.
6. CASE 3 - Editing Usage HInt After
Allocating it to any Link.
7. • Allocate a field to any link
type, select such field and try
to edit its Usage Hint.
• The system allows to updated Usage Hint successfully.
• The new value is reflected when the field is viewed.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 8 of 67
### Verify the Text field size specification and data constraints - [TC-488462]
Step No. 
Action Test Data Expected Result
1. • Select the Text Field that you have created.
• Edit properties of a Text field and locate the
size (maximum characters) property.
The UI allows specifying
the size of the text field in
terms of number of
characters allowed.
2. Set the size property to 250 and then attempt to
increase it beyond 250 for a regular text field.
The system does not
allow a size value greater
than 250 for non-Name
text fields.
3. Attempt to enter data in negative integer and save. System prevents adding
the negative integers
4. Attempt to enter data 0 size System prevents adding
the 0 as a size.
5. Attempt to enter letters or garbage value System will prevents
entering them.
### Verify the Large Text field size specification and data constraints - [TC-488463]
Step No. 
Action Test Data Expected Result
1. Pre-Condition
New Large Text Field is Created.
2. Edit properties of a Large Text field and
locate the Field Size property.
The UI allows specifying the maximum
number of characters allowed for a Large
Text field.
3. Attempt to set the size above 999999999
characters.
• System will accept a size 999999999
for a Large Text field.
• The system does not accept a size

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 9 of 67
greater than 999999999 for a Large
Text field.
4. Set the size property of the Large Text field
to 0.
• The system will allow to save the size
as 0
• The system interprets size 0 as
allowing unlimited text in the field.
5. Copy any plain text and paste it in Field
Size property and save configuration.
• The system will show a proper info
mesage.
• The system interprets size 0 as
allowing unlimited text in the field.
### Veirfy that user cannot change Field caption when for field having
### ECL_ALLOW_MODIFY_LABEL is N - [TC-488461]
Step No. 
Action Test Data Expected Result
1. Identify a field whose ECL record
has ECL_ALLOW_MODIFY_LABEL
set to 'N' and open its properties for
editing.
User following query to identify such field -
SELECT DISTINCT
ECL_LABEL AS Field_Name,
CASE
WHEN ECL_SYSTEM = 'Y' THEN 'System
Field'
ELSE 'Custom Field'
END AS Field_Type,
ECL_ALLOW_MODIFY_LABEL,
ECL_ALLOW_MODIFY_PROPERTIES
FROM UNF_ECL
WHERE ECL_TBL_IND = 'SAT'
AND ECL_ALLOW_MODIFY_LABEL = 'N'
ORDER BY ECL_LABEL;
The Field Caption control is disabled or
otherwise not editable by the user.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 10 of 67
2. Attempt to change the caption of
such field and save the field.
The system does not allow the caption
change, confirming that captions canno
be changed when
ECL_ALLOW_MODIFY_LABEL is 'N'.
### Veirfy that user cannot change Field caption when for field having
### ECL_ALLOW_MODIFY_LABEL is N - [TC-488461]
Step No. 
Action Test Data Expected Result
1. Identify a field whose ECL record
has ECL_ALLOW_MODIFY_LABEL
set to 'N' and open its properties for
editing.
User following query to identify such field -
SELECT DISTINCT
ECL_LABEL AS Field_Name,
CASE
WHEN ECL_SYSTEM = 'Y' THEN 'System
Field'
ELSE 'Custom Field'
END AS Field_Type,
ECL_ALLOW_MODIFY_LABEL,
ECL_ALLOW_MODIFY_PROPERTIES
FROM UNF_ECL
WHERE ECL_TBL_IND = 'SAT'
AND ECL_ALLOW_MODIFY_LABEL = 'N'
ORDER BY ECL_LABEL;
The Field Caption control is disabled or
otherwise not editable by the user.
2. Attempt to change the caption of
such field and save the field.
The system does not allow the caption
change, confirming that captions canno
be changed when
ECL_ALLOW_MODIFY_LABEL is 'N'.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 11 of 67
### Verify that field properties updation is disallowed when ECL_ALLOW_MODIFY_PROPERTIES
### is N - [TC-488473]
Step No. 
Action Test Data Expected Result
1. Identify a field whose ECL record
has
ECL_ALLOW_MODIFY_PROPERTI
ES set to 'N' and open its properties
for editing.
Use following query to find such fields
-
SELECT DISTINCT
ECL_LABEL AS Field_Name,
CASE
WHEN ECL_SYSTEM = 'Y' THEN
'System Field'
ELSE 'Custom Field'
END AS Field_Type,
ECL_ALLOW_MODIFY_PROPERTIES
AS Are_Properties_Modifiable
FROM UNF_ECL
WHERE ECL_TBL_IND = 'SAT' AND
ECL_ALLOW_MODIFY_PROPERTIES =
'N'
AND ECL_SHOW_FOR_FORM_CSTMZ
= 'Y'
ORDER BY ECL_LABEL;
• Most or all property controls other
than allowed exceptions are disabled
or read-only, preventing modification.
[Usage Hint ]
2. Attempt to change a property (such
as type, size where not exempt) and
save.
The system rejects the property change,
enforcing that properties cannot be edited
when
ECL_ALLOW_MODIFY_PROPERTIES is
'N'.
### Verify the Name Text Field field size specification. - [TC-489647]
Step No. 
Action Test Data Expected Result

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 12 of 67
1. • Select the Name SYstem Text Field.
• Edit properties of a Text field and locate the
size (maximum characters) property.
The UI allows specifying
the size of the text field in
terms of number of
characters allowed.
2. Set the size property to 4000 and then attempt to
increase it beyond 4000 for a regular name text field.
The system does not
allow a size value greater
than 4000 for non-Name
text fields.
3. Attempt to enter data in negative integer and save. System prevents adding
the negative integers
4. Attempt to enter data 0 size System prevents adding
the 0 as a size.
5. Attempt to enter letters or garbage value System will prevents
entering them.
### Calculated Fields for Link Types - [CLLG-491778]
### Verify Calculated Field Creation and Configuration. - [TC-491074]
Step No. 
Action Test Data Expected Result
1. Precondition:
• User is logged in as Administrator on
TopTeam Web.
• User is already landed on the field type
creation editor.
2. CASE1 - Calculated Text Field
3. • Click the New Field dropdown and select • Field Caption: Formatted Title 
• Verify that the system crea

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 13 of 67
Calculated Field then select Text field.
• Enter Field Caption.
• Set Field Size.
• Select Script Language.
• Enter the text formula in the Calculation
Formula editor.
• Click Check Syntax and click Save.
• Field Type: Text.
• Field Size: 250.
• Script Language: JavaScript.
• Formula:
var id = GetFieldValue("ID");
var name = GetFieldValue("Name");
Output = "[" + id + "] " + name;
calculated field Summary D
successfully.
• The field should appear in
for the inclusion or allocati
4. CASE2 - Calculated Numeric Field
5. 
7.Click the New Field dropdown and select
Calculated Field then select Numeric.
8.Enter Field Caption.
9.Select Script Language.
10. Enter the numeric formula in the
Calculation Formula.
11. Click Check Syntax and click Save.
• Field Caption: Weighted Effort.
• Field Type: Numeric.
• Script Language: JavaScript.
• Formula:
var effort = GetFieldValue("Est. Effort
(Hrs)");
var weight =
GetWeightageOf("Priority");
Output = effort * weight;
• Verify that the system crea
Decimal calculated field W
Effort successfully.
• The field should appear in
for the inclusion or allocati
6. CASE3 - Field inclusion or allocation
7. 
• Click the Add Fields
• Select the newly created calculated fields
Summary Display & Weighted Effort in the
available fields.
• Select both of them and click Save.
Fields to Include -
• Summary Display (Text)
• Weighted Effort (Decimal).
• Verify that both calculated
added successfully.
### Verify Database Integrity and Formula Storage for Custom Calculated Fields - [TC-514704]
Step No. 
Action Test Expected Result

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 14 of 67
Data
1. After creating a calculated field, inspect its
corresponding UNF_ECL record in the database.
Execute the following unified query to verify the
field’s database integrity, metadata configuration,
and stored formula script:
SELECT
E.ECL_LABEL AS [Field Caption],
S.SAT_NAME AS [Link Type],
E.ECL_DB_COL_NAME AS [DB Column
Name],
E.ECL_IS_CALC_COL AS [Is Calculated],
E.ECL_IS_USER_CREATED AS [Is User
Created],
E.ECL_IS_READ_ONLY AS [Is Read Only (On
Form Layout)],
V.VWS_ID AS [Formula Record ID],
E.ECL_VALID_VALUES_LST_ID AS [ECL Link ID],
V.VWS_TARGET_TYPE AS [Target Type],
V.VWS_APP_TYPE AS [App Type],
V.VWS_NAME AS [Formula Name],
V.VWS_DATA1 AS [Formula Script]
FROM dbo.UNF_ECL E
INNER JOIN dbo.UNF_VWS V
ON E.ECL_VALID_VALUES_LST_ID = V.VWS_ID
INNER JOIN dbo.UNF_SAT S
The query successfully returns the calculated
field record showing:
• Database Link: ECL Link ID exactly
matches the Formula Record ID.
• Formula Script: Target Type = CEXP
(App Type 4) and the Formula Script
displays the correct formula configured
in the UI.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 15 of 67
ON E.ECL_ETP_ID =
ISNULL(S.SAT_USE_ECL_OF_SAT_ID, S.SAT_ID)
WHERE E.ECL_TBL_IND = 'SAT'
AND S.SAT_NAME = 'Field Name'
### Verify Script Backward Compatibility for Calculated Fields when Data is migrated from
### Classic(V14) to NG. - [TC-491071]
Step No. 
Action Test Data Expected Result
1. 
• Create a multiple calculated field with the
formula in JavaScripts.
Fire this query to see all the fieds
configured using Javascript
SELECT DISTINCT
E.ECL_LABEL AS [Field Name], -- The
actual UI Name of the field
V.VWS_NAME AS [Database Column Name], --
The internal DB Column code
V.VWS_REC_TYPE2 AS [Script Language], --
JS (JavaScript), P (Pascal), B (Basic)
CAST(V.VWS_DATA1 AS VARCHAR(MAX))
AS [Formula]
FROM
UNF_VWS V
INNER JOIN
UNF_ECL E ON V.VWS_NAME =
E.ECL_DB_COL_NAME
WHERE
V.VWS_REC_TYPE = 'CEXP'
AND E.ECL_IS_CALC_COL = 'Y' --
Filters ONLY calculated fields
Calculated field with there script
language are shown in query.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 16 of 67
ORDER BY
[Field Name];
2. CASE1# - Javascript-based calculated field
from Classic is migrated to NG
3. • Select the field configured with JavaScript
Language.
• Observer its configuration.
System will not show the language
selection dialog for it.
4. CAE2# - BASIC-based calculated field from
Classic is migrated to NG
5. 
• Use the already configured calculated field
with JavaScript Language,
• Update its VWS_REC_TYPE2 to B using
the update query.
Fire the following query -
UPDATE V
SET V.VWS_REC_TYPE2 = 'B' -- Use
'P' for Pascal, 'B' for Basic, or 'JS' for
JavaScript
FROM UNF_VWS V
INNER JOIN UNF_ECL E ON
V.VWS_NAME =
E.ECL_DB_COL_NAME
WHERE E.ECL_LABEL = '<< Enter the
Name of your Field >>' -- Replace with
your UI Field Name AND
V.VWS_REC_TYPE = 'CEXP' AND
E.ECL_IS_CALC_COL = 'Y';
• System will show the langua
selection dialog for it with Ba
preselected.
• It will also show the JavaScr
selection.
6. CAE3# - PASCAL-based calculated field from
Classic is migrated to NG
7. 
12. Select the field configured with
JavaScript Language,
UPDATE V
SET V.VWS_REC_TYPE2 = 'P'
• System will show the langua
selection dialog for it with Pa
as preselected.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 17 of 67
13. Update its VWS_REC_TYPE2 to P
using following query.
FROM UNF_VWS V
INNER JOIN UNF_ECL E ON
V.VWS_NAME =
E.ECL_DB_COL_NAME
WHERE E.ECL_LABEL = '<< Enter the
Name of your Field >>'
AND V.VWS_REC_TYPE = 'CEXP'
AND E.ECL_IS_CALC_COL = 'Y';
• It will also show the JavaScr
selection.
### List & Multi-Value Fields for Link Types - [CLLG-491809]
### Allowed Values Management - [CLLG-491817]
### Verify that system allows creating list value with valid Value, Usage Hint and Weightage
### and saves successfully - [TC-490385]
Step No. 
Action Test Data Expected Result
1. Precondition -
• User is logged in as System
Administrator
• User has alreadyed created list field
user Select List Field > Click on Edit
List of Values.
2. • Click on New Button.
• Enter Value, Weightage, Usage Hints
• Click Save
• Value for the field will be created
successfully.
• Entered Value, Usage Hint and
Weightage will saved and

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 18 of 67
displayed in the list correctly.
3. Case1# Usage Hint.
4. • Click on New.
• Enter valid Value.
• Enter Usage Hint within allowed length
i.e . 500 characters
• Click on Save.
Usage Hint should be saved and
displayed correctly on the Grid.
5.
14. Click on New.
15. Enter valid Value.
16. Enter Usage Hint exceeding
allowed length. i.e more than 500
characters
17. Click on Save.
Usage Hint should not be saved and
displays a validtion message.
6. Case 2# Weightage Value
7. Case 2.1# Entered weightage under
minimun allowed value i.e < 100
8. 
• Click New.
• Enter valid value.
• Enter minimum allowed weightage. i.e - 65
• Save.
Max Value : 100
Min Value : 0
Enter : 65
System will accept boundary values and
save successfully.
9. Case 2.2# Entered weightage exactly to
boundary value i.e = 100

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 19 of 67
10. 
• Click New.
• Enter valid value.
• Enter max allowed weightage. i.e 100
• Save.
Max Value : 100
Min Value : 0
Enter : 100
System will accept the value.
11. Case 2.3# Entered weightage greater than
the boundary value i.e > 100
12. 
• Click New.
• Enter valid value.
• Enter more than allowed weightage.
• Save.
Max Value : 100
Min Value : 0
Enter : 135
System will not accept the value show a
proper validation.
13. Case 2.4# Entered -negative weightage i.e
< 0
14. 
• Click New.
• Enter valid value.
• Enter less than allowed weightage.
• Save.
Max Value : 100
Min Value : 0
Enter : - 23
System will not accept the value show a
proper validation.
15. Case 2.5# Entered minimum weightage
i.e 0
16. 
• Click New.
• Enter valid value.
• Enter minimum allowed weightage.
• Save.
Max Value : 100
Min Value : 0
Enter : 0
System will accept boundary values and
save successfully.
17. Case 2.6# Entered Non-Numeric value i.e

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 20 of 67
"Absc"
18. • Click on New.
• Enter valid Value.
• Enter Weightage as "ABC".
• Click on Save.
• System should reject input.
• Validation message should be
displayed.
### Verify that system does not allow duplicate list values and shows validation message - [TC-
### 490387]
Step No. 
Action Test Data Expected Result
1. Precondition -
• User has selected List Field
from the Grid
2. CASE1# - Exact Duplicate Value
Validation
3. • Click on the Edit List Of
Values button it opens
Customize Values Dialog.
• Click on New button.
• Create a value "Medium" and
save.
• Click on New.
• Enter Value as "Medium"
again.
• Click on Save.
• System should not allow duplicate value.
• Proper validation message should be displayed.
4. CASE2# Duplicate Value

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 21 of 67
Validation with Leading and
Trailing Spaces
5. • Attempt to add the value with
trailing spaces: "Medium "
• Save the value.
Try with these
values:
18. "Medi
um "
19. "
Medium"
20. " Med
ium "
• System should trim unnecessary leading/trailing
spaces.
• System should identify the value as a duplicate of
the existing "Medium" value.
• Duplicate value should not be allowed to save.
• Proper validation/error message should be
displayed to the user.
6. Case3# Insensitive Duplicate
Value Validation
7. Click on “New”.
Attempt to add the following values:
• "medium"
• "MEDIUM"
• "MeDiuM"
Save the value
• System should treat the values as case-insensitive
duplicates of the existing "Medium" value.
• Duplicate value should not be allowed to save.
• Proper validation/error message should be
displayed.
### Verify that system trims leading and trailing spaces in Value and saves correctly - [TC-
### 490388]
Step No. 
Action Test Data Expected Result
1. Precondition -
User is on Customize Values
Screen.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 22 of 67
2. 
• Click on New button.
• Enter Value as " Low " .
• Click on Save.
Value should be saved as
"Low" without extra
spaces.
### Verify that system allows editing existing list value and updates correctly - [TC-490394]
Step No. 
Action Test Data Expected Result
1. • Select an existing value of a
field.
• Modify Its Value and Usage
Hint.
• Click Save.
Updated value should be
reflected in list.
2. • Navigate to some other field
in the editor and return back.
System will show the
updated list values.
### Verify that arrange values with all possible options in arrange dropdown - [TC-514965]
Step No. 
Action Test Data Expected Result
1. 
Select a value.
Click on the Arrange Button.
System show following
options -
• Move up
• Move Down
• Move to Top
• Move to Bottom
• Arrange

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 23 of 67
Alphabetically
2. Case1# Move Up
3. Select a Value at bottom Perform
Move Up operation
System will move the
value one value Up
4. Select the Top Value
Perform Move Up operation
System will make the
option disable as user
cannot move it Up
5. Select the Botton Value
Perform Move Up operation one
after other.
System will keep moving
the value one value up
and up till it reaches the
top.
6. Case2# Move Down
7. Select a Value at bottom
Perform Move down operation
System will make the
option disable as user
cannot move it down
8. Select the Top Value Perform Move
Down operation one after other.
System will keep moving
the value one value down
and down till it reaches
the top.
9. Select the Botton Value
Perform Move down operation
System will move the
value one value Up
10. CASE3# Move to Top
11. Select a value that is not on buttom
and perform the operation
System will move the
value to the first row.
12. Select the value at the top and try to
perform the operation
System wil not allow to
perform the operation

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 24 of 67
13. CASE4# Move to Top
14. Select a value that is not on top and
perform the operation
System will move the
value to the last row.
15. Select the value at the bottom and
try to perform the operation
System wil not allow to
perform the operation
16. CASE5# Arrange Alphabetically
17. Select any value and Perform this
operation
System will arrange all
the values of the lists in
alphabetical order.
18. Case6# Data Integrity.
19. Navigate to the some other field in
the editior and again come back to
the same field configuration.
The values appears in the
same order as it is
configured for the field &
isn't changed on reloading
them.
### Verify that system does not allow editing list value to an already existing duplicate value -
### [TC-490475]
Step No. 
Action Test Data Expected Result
1. Precondition -
• There is a list Project Priority with
Values
1. "High"
2. "Low""
3. "Lowest"
4. "Highest"
5. "Need Now...!!"

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 25 of 67
• User has selected Project Priority
List.
2. 
Edit the "Need Now..!!" to "Highest".
Save
• Ensure that system does not allow
to updated it to Highest as its
already there.
• It will show a proper message.
3. CASE1# Duplicate Value Validation with
Leading and Trailing Spaces
4. 
• Edit the "Need Now..!!" to "Highest
".
• Save the value.
Try with these
values:
• "Highest ".
• " Highest"
• " Highest "
21. System should trim
unnecessary leading/trailing spaces.
22. System should identify the
value as a duplicate of the existing.
23. Duplicate value should not be
allowed to save.
24. Proper validation/info
message should be displayed to the
user.
5. Case2# Insensitive Duplicate Value
Validation
6. Click on “New”.
Attempt to add the following values:
• "Highest"
• "HIGHEST"
• "HiGheST"
Save the value
• System should trim unnecessary
leading/trailing spaces.
• System should identify the value as
a duplicate of the existing.
• Duplicate value should not be
allowed to save.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 26 of 67
• Proper validation/info message
should be displayed to the user.
### Verify that system allows creating list value with correct character limit i.e 80 chars limit
### and special characters limitation. - [TC-490465]
Step No. 
Action Test Data Expected Result
1. Enter the text in value field having 80 characters and
save the value 
System will allow to save this value for the list.
2. 
Enter the text in value field having 81 character and
save the value
System will not allow to save this value for the list.
3. Enter the text in value field having 0 characters and
save the value
• System should not allow saving.
• Validation message should indicate Value is
mandatory.
• No new value should be created.
4. Enter the text in value field having " " space and save
the value
System will not allow to save this value for the list.
5. Enter value with special characters
Click on Save.
Enter Value with any of
charcters: / \ : * ? " < > |
System will not allow to save this value for the list.
### Reuse List Fields - [CLLG-514706]
### Verify User Can Create Field by Reusing Existing List of Values and Use It in Record - [TC-
### 490431]
Step No. 
Action Test Data Expected Result

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 27 of 67
1. 
• Click on New Field.
• Select field type as List and create new one.
• Choose option to reuse existing system list.
• Select an available system list.
• Save the field.
Values of Field selected as a source list
is saved properly.
2. 
Execute the following Query with name of the
field in it
SELECT
E.ECL_ID AS Field_ID,
E.ECL_LABEL AS Field_Name,
E.ECL_FIELD_KIND AS Field_Type,
L.LST_NAME AS Reused_List_Name,
L.LST_SYSTEM AS Is_System_List, -- 'Y'
confirms it successfully reused a system list
(SELECT STUFF((SELECT ', ' + VAL_VALUE
FROM UNF_VAL
WHERE VAL_FOR_ID = L.LST_ID
ORDER BY VAL_DISP_SEQ
FOR XML PATH(''), TYPE).value('.',
'NVARCHAR(MAX)'), 1, 2, '')) AS
Reused_List_Options
FROM UNF_ECL E
INNER JOIN UNF_LST L ON
E.ECL_VALID_VALUES_LST_ID = L.LST_ID
WHERE E.ECL_LABEL = '<<Enter the name of
You will be able to see the field the
linkage and newly added field values
and values of the lists.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 28 of 67
the field>>'
AND E.ECL_CSTM_FLD = 'Y';
3. 
• Click on New Field.
• Select field type as Multi-Value List and create
new one.
• Choose option to reuse existing system list.
• Select an available system list.
• Save the field.
Values of Field selected as a source list
is saved properly.
4. 
Execute the following Query with name of the
field in it
SELECT
E.ECL_ID AS Field_ID,
E.ECL_LABEL AS Field_Name,
E.ECL_FIELD_KIND AS Field_Type,
L.LST_NAME AS Reused_List_Name,
L.LST_SYSTEM AS Is_System_List, -- 'Y'
confirms it successfully reused a system list
(SELECT STUFF((SELECT ', ' + VAL_VALUE
FROM UNF_VAL
WHERE VAL_FOR_ID = L.LST_ID
ORDER BY VAL_DISP_SEQ
FOR XML PATH(''), TYPE).value('.',
'NVARCHAR(MAX)'), 1, 2, '')) AS
Reused_List_Options
You will be able to see the field the
linkage and newly added field values
and values of the lists.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 29 of 67
FROM UNF_ECL E
INNER JOIN UNF_LST L ON
E.ECL_VALID_VALUES_LST_ID = L.LST_ID
WHERE E.ECL_LABEL = '<<Enter the name of
the field>>'
AND E.ECL_CSTM_FLD = 'Y';
### Verify that any modification applied to this comman list of values will be reflected in all
### the fields reusing it. - [TC-490833]
Step No. 
Action Test Data Expected Result
1. PreCondtion:
User have user defined list of value with
values in them.
2. Modify the values of this list
• Hide some values of the list.
• Change the order of the values in the
list.
Save the changes
Ensure that the values are updated
in all the fields where this LOVs are
used.
3. Reuse this field as a source of some other
field and save it.
System will reflect the changes as
per the latest updated in the LOVs.
• Values in field is shown
exactly as per the
configuration.
4. Execute the following query to with the
name of the list.
Same values will be configured and
saved in the database.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 30 of 67
SELECT
E.ECL_LABEL AS Reused_In_Field,
L.LST_NAME AS List_Name,
V.VAL_VALUE AS Allowed_Values,
V.VAL_INACTIVE AS Is_Hidden,
V.VAL_DISP_SEQ AS Display_Order
FROM UNF_LST L
INNER JOIN UNF_ECL E ON
E.ECL_VALID_VALUES_LST_ID = L.LST_ID
INNER JOIN UNF_VAL V ON
V.VAL_FOR_ID = L.LST_ID
WHERE L.LST_NAME = '<< Enter the Name
List>>'
AND E.ECL_CSTM_FLD = 'Y'
ORDER BY V.VAL_DISP_SEQ;
### Verify that system allows detaching a reused list and converting it to a standalone list -
### [TC-490501]
Step No. 
Action Test Data Expected Result
1. PreCondtion:
• User have user defined list of value
with values in them.
• User reused the list of value for a field.
2. Modify field's configuration and switch the
field from reused field to Define Values
specific for this Field
• System will detach field from reused LOV.
• System will list the LOV according to the recent
updates, separate value defined for the field.
3. Execute the following query to ensure the • Separate values defined for the field will be shown.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 31 of 67
same value configured is saved in the DB.
SELECT
E.ECL_LABEL AS Field_Name,
L.LST_NAME AS Reused_List_Name,
V.VAL_VALUE AS Allowed_Value
FROM UNF_ECL E
LEFT JOIN UNF_LST L ON
E.ECL_VALID_VALUES_LST_ID = L.LST_ID
LEFT JOIN UNF_VAL V ON V.VAL_FOR_ID
=
COALESCE(E.ECL_VALID_VALUES_LST_I
D, E.ECL_ID)
WHERE E.ECL_LABEL = 'Name of the field'
and e.ecl_etp_id = 90
ORDER BY V.VAL_DISP_SEQ;
• Values related to the reused field which was
configured will not be shown
### System List Management - [CLLG-491816]
### Verify System List with mandatory Name and valid character limit i.e 45 chars and Special
### Char Restriction. - [TC-490947]
Step No. 
Action Test Data Expected Result
1. Preconditions:
User should have System Administrator
permissions.
2. Fire this DB Query to check what is the
character limit of the list name and description
field
SELECT
COLUMN_NAME,
DATA_TYPE,
System will give following result -
LST_NAME varchar 45
LST_DESCR varchar 250

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 32 of 67
CHARACTER_MAXIMUM_LENGTH
FROM
INFORMATION_SCHEMA.COLUMNS
WHERE
TABLE_NAME = 'UNF_LST'
AND COLUMN_NAME IN ('LST_NAME',
'LST_DESCR');
3. CASE 1# - Name of List
4. • Navigate to the Manage Common Lists
.
• Click on New List to create a new User
Defined List.
• Enter a Name for the list containing 45
characters.
• Click Save.
System allow creating the system list
with 45 characters and saves
successfully.
5. Verify by entering more than 45 characters System will not allow to save the list
6. Verify by entering exactly 45 characters System will allow to save the list
7. Verify by entering no character System will not allow to save
8. Verify by entering single character System will allow to save the list with
single character
9. Verify by entering special characters in the
Name field (e.g., / \ : * ? " < > |).
System will not allow to save the list
with special character
10. CASE 2# - Description of List
11. • Navigate to the Manage Common Lists
.
• Click on New List to create a new User
Defined List.
• Enter a Name for the list.
• Enter the description 250 characters
List will be saved.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 33 of 67
• Click Save.
12. Verify by entering more than 250 characters
in description
System will not allow to save the list
13. Verify by entering exact 250 character in
description field
System will allow to save the list
14. Verify by entering no character in descritption
field
System will allow to save, as
description is optional.
15. Verify by entering single character in
description field
System will allow to save the list with
single character in description
16. Execute the following query to ensure with
the name of the List
SELECT
LST_NAME AS List_Name,
LST_DESCR AS List_Description
FROM UNF_LST
WHERE LST_NAME = '<<Enter Name Of
List>>';
Same values will be configured and
saved in the database.
### Verify that system prevents the deletion of a user defined list if it is currently in use by any
### field. - [TC-490950]
Step No. 
Action Test Data Expected Result
1. 
PreCondition -
A User Defined List exists and is
used by a least one active field.
2. 
• Navigate to the Manage
Common Lists
System prevents deletion
and shows an information

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 34 of 67
• Select the list that is currently
in use.
• Click Delete.
message that the list is in
use and cannot be
deleted.
### Verify that system prevents the deletion of System Defined list having LST_SYSTEM = 'Y' -
### [TC-488494]
Step No. 
Action Test Data Expected Result
1. PreCondition:
• User has deifned multiple list
of values.
• This field is used by multiple
fields
2. Fire this Query
SELECT DISTINCT
e.ECL_LABEL AS [Field Name],
l.LST_NAME AS [Assigned List],
l.LST_SYSTEM AS
[LST_SYSTEM]
FROM
dbo.UNF_ECL e
JOIN
dbo.UNF_LST l ON
e.ECL_VALID_VALUES_LST_ID =
l.LST_ID
ORDER BY
l.LST_SYSTEM, e.ECL_LABEL;
It will return the all the list
with its corresponding
value of LST_SYSTEM.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 35 of 67
3. Select the List from where
LST_SYSTEM = 'Y' and try to delete
it from the web applicaiton.
System will not allow to
delete that list.
### System should not allow to delete a System List if it is in use. - [TC-490432]
Step No. 
Action Test Data Expected Result
1. Precondition -
• User landed on to Configure Fields
Editor.
• User create a list Field.
2. • Create a user-defined LOV (Common
List) and save it.
• Assign this LOV to a field using
“Reuse Values from Existing List”
• Save the field configuration
• Delete the referenced LOV(Common
List) from the system
• Re-open the same field configuration
• Attempt to save the field without
selecting a new LOV
• System should not allow saving the field
with a missing/invalid LOV reference
• User should be prompted to select a
valid LOV.
OR
• System should automatically switch to
“Define Values specific for this Field” and
allow usage of field-level values.
### Dependent List Configuration - [CLLG-491819]
### Verify user can make a List field dependent on another List field - [TC-490400]
Step No. 
Action Test Data Expected Result

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 36 of 67
1. Pre-Conditions:
A List field exists and user is on the
Allowed Values configuration
screen.
2. • Select the list field in
Configure Record Type field.
• Select Define Values
specific for this Field option.
• Select Are allowed values
for this field dependent on
the values in another field?
option
• Select a List field from
Allowed Values are
Dependent On.
• Save the field.
The field is saved as a
dependent List field and
the selected parent field is
stored.
### Verify user can make a Multi-Value field dependent on another List field - [TC-490951]
Step No. 
Action Test Data Expected Result
1. 
Pre-Conditions: A Multi-Value field
exists and user is on the Allowed
Values configuration screen.
2. • Select a List field from
Allowed Values are
Dependent On dropdown.
• Save the field.
The Multi-Value field is saved
as dependent on the selected
List field.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 37 of 67
### Verification of Allowed Values dropdown while configuring depenedent field. - [TC-
### 490955]
Step No. 
Action Test Data Expected Result
1. Pre-Conditions:
The system has List fields,
Multi-Value fields and other field
types.
2. Case1# - List Field Listing
Restriction
3. • Open the dependency
dropdown.
• Check the available field list.
• Only List fields are shown in Allowed Values are
Dependent dropdown.
• Ensure that text field, or anyother fields types are
not listed in this dropdown.
4. Case2# - Current Field
Restrictions
5. • Open Allowed Values are
Dependent On dropdown.
• Check the available field list.
• The current field (the field that you are now
configuring) is not shown as a selectable parent
field.
### Verify user can add multiple allowed values for a parent field's single value. - [TC-490957]
Step No. 
Action Test Data Expected Result
1. 
Pre-Conditions:
A dependent field is already configured and
saved

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 38 of 67
2. Open Edit List Of Values. A parent value is selected
in the Customize value
wizard.
Parent Value* - The value
from the field selected as
source of dependent field
is selected
3. Click New.
Enter value details in the popup.
Click Save.
The new value is added
for the selected parent
value.
4. Execute the following query -
SELECT
Field.ECL_LABEL AS [Field
Name],
Parent.ECL_LABEL AS
[Depends On Field],
ParentVal.VAL_VALUE AS
[When Parent Value Is],
Val.VAL_VALUE AS [Show
This Value],
Val.VAL_INACTIVE AS [Is
Hidden]
FROM UNF_ECL Field
INNER JOIN UNF_VAL Val
ON Val.VAL_FOR_ID =
Field.ECL_ID
OR Val.VAL_FOR_ID =
Field.ECL_VALID_VALUES_LST_ID
INNER JOIN UNF_VAL ParentVal
ON
Val.VAL_DEPENDENT_ON_VAL_I
D = ParentVal.VAL_ID
Enter the name of
the field.
It will show the name of
the field, dependent field,
and all the meta data, it
will also show the hide
and unhide configuration
with display sequence.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 39 of 67
LEFT JOIN UNF_ECL Parent
ON
Field.ECL_DEPENDENT_ON_ECL_
ID = Parent.ECL_ID
WHERE Field.ECL_LABEL = 'List -
0001' -- Change this to your field
name
ORDER BY ParentVal.VAL_VALUE;
### Verify values of one parent value are not shown for another parent value - [TC-490958]
Step No. 
Action Test Data Expected Result
1. 
Pre-Conditions: A dependent field has
values configured under multiple parent
values.
2. • Select first parent value.
• View the allowed values grid. 
for eg.
Parent Value - Defect Type = Cosmetic
Child Value - Child Value 1, Child Value 2 etc,
Only the values mapped to the selected parent
value are shown.
3. • Change the parent value and
Select other value in
dropdown.
• View the allowed values grid
again.
for eg.
Parent Value - Defect Type = API Issue
Child Value - 503 Error, 403 Error, 400 Error,
Only the values mapped to the selected
parent value are shown.
### Verify duplicate value name is not allowed across different parent values - [TC-490960]
Step No. 
Action Test Data Expected Result

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 40 of 67
1. 
Pre-Conditions: A dependent field has one
value saved under one parent value.
2. Select another parent value.
Click New.
Enter the same value name that
already exists under another parent
value.
Save the value.
The duplicate value is not
allowed even if the parent value
is different.
### Verify that system allows removing dependency configuration and list behaves as
### independent field - [TC-490445]
Step No. 
Action Test Data Expected Result
1. Precondition - Dependent list configured.
2. 
Navigate to field configuration. Remove dependency settings.
Save.
Field should behave as normal independent list
with all values visible.
3. Execute the following query to verify that the
field dependency configuration has been
successfully removed from the field settings in
the ECL:
SELECT
ChildField.ECL_LABEL AS Field_Name,
ParentField.ECL_LABEL AS
Parent_Field_Name,
ChildField.ECL_DEPENDENT_ON_ECL_ID AS
Dependent_On_ID
FROM UNF_ECL ChildField
LEFT JOIN UNF_ECL ParentField ON
ChildField.ECL_DEPENDENT_ON_ECL_ID =
Enter the name of the field. Parent_Field_Name and
Dependent_On_ID are both NULL / None

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 41 of 67
ParentField.ECL_ID
WHERE ChildField.ECL_LABEL = '<<Name of the
field>>';
### Verify that system does not allow configuring circular dependency between list fields -
### [TC-490406]
Step No. 
Action Test Data Expected Result
1. Precondition - User is in dependency
configuration.
2. 
Attempt to set Field A dependent on Field B
and Field B dependent on Field A.
Save configuration.
System will not allow
creating such field
configurations
### Verify that system prevent deleting the field that has dependent field and show a proper
### info message. - [TC-490504]
Step No. 
Action Test Data Expected Result
1. 
Preconditions:
• User should have System
Administrator permissions
• A List field exists and has
been configured as a parent
field for a dependent child
field
(e.g., Field Offer is created

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 42 of 67
where Discount is selected as
Dependent Field)
2. • Select the List field that
contains the values and is
mapped as the parent for
field
• Now attempt to delete the
selected field.
• System will not allow to delete such field.
• Ensure that a proper info message is to address
this scenario is provided.
• Ensure that message is grammatically correct and
usable.
### Include a Field in a Link Type - [CLLG-491774]
### Verify that user can include the field to a specific link type. - [TC-491624]
Step No. 
Action Test Data Expected Result
1. • User navigates to a link type's fields configuration
editor.i.e (Configure Link Type Fields)
• Switch to the "Allocate Fields to Link Types" tab.
System show all the shipping fields for all link types.
2. • System shows a Link Type Selection Dropdown.
• Open the link type selection dropdown.
• Field shows valid link types in the link type
selection dropdown.
• Ensure that field which are shown on the
interfaces of the topteam are only shown on the
link type selection dropdown.
3. Select the link type from the dropdown list. 
• All field already allocated for the selectedlink
types are loaded.
• If no fields are allocated for the link type, a

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 43 of 67
proper info message showning no field
allocated for the fields is populated.
4. Open the field selection dilog for the link. 25. System will list down all the master fields
that can be included for selected link type.
26. Ensure that already included field type
are not listed in the dropdown again.
5. Select the Field and Added it Selected field will be allocated to the selected link
type.
6. Execute the following query with the link type
name -
DECLARE @LinkTypeName NVARCHAR(200) =
N'<<Link Type Name>>';
SELECT
s.SAT_NAME AS [Link Type],
e.ECL_LABEL AS [Field Name],
e.ECL_DB_COL_NAME AS [DB Column],
e.ECL_FIELD_KIND AS [Field Type],
e.ECL_VISIBLE AS [Visible],
e.ECL_INACTIVE AS [Inactive],
e.ECL_SYSHIDDEN AS [System Hidden],
e.ECL_DISP_SEQ AS [Display Seq]
FROM dbo.UNF_SAT s
JOIN dbo.UNF_ECL e
ON e.ECL_TBL_IND = 'SAT'
AND e.ECL_ETP_ID =
ISNULL(s.SAT_USE_ECL_OF_SAT_ID,
s.SAT_ID)
WHERE s.SAT_NAME = @LinkTypeName
ORDER BY e.ECL_DISP_SEQ, e.ECL_LABEL;
It will list all the fields included for the selected link
type.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 44 of 67
### Verify restricted/system fields cannot be added - [TC-514972]
Step No. 
Action Test Data Expected Result
1. • Open “Add Field” list
• Try to locate the
restricted/system fields
Use following Query to Find Such Field -
Select ECL_LABEL, *
FROM UNF_ECL
WHERE (ECL_CSTM_FLD_USED = 'N' OR
ECL_SYSHIDDEN = 'Y' OR ECL_SYS_FLAG1
= 'N') and
ECL_ETP_ID = 90
• Restricted/system fields should
not be visible or selectable for
inclusion.
• Only allowed fields for the field
types and specific to the field
type should be shown for
inclusion.
### Verify that Included field properties not editable except Usage Hint - [TC-488485]
Step No. 
Action Test Data Expected Result
1. CASE1# - For Text, Large Text
Field.
2. Include a master field and then open
its properties.
Most properties are read-only and cannot be edited;
• Only Usage Hint and Size is editable
3. CASE2# - Other All Fields
4. Include any master field other that
Text, Large Text field and try to edit
its properties.
All other fields are non editable.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 45 of 67
### Verify that configuration set for the field in System wide setting is as it is inherited in the
### record after inclusion. - [TC-514967]
Step No. 
Action Test Data Expected Result
1. Include a field from system level into
a specific link type.
The same configuration is copied here in the
record type. Ensure the field configuration like -
• Usage Hint,
• Caption,
• Size,
• Trace Link,
• Record Type Selected, etc
All are copied as it is in the record type.
### Delete a Master Field for Links ### [STORY-27638] - [CLLG-491772]
### Verify that user can delete a master field for links not associated with any link type, and
### confirm it removes the ECL record from the database. - [TC-491619]
Step No. 
Action Test Data Expected Result
1. Create a Master Field for the Link Field will be successfully created.
2. Execute the following query -
• SELECT COUNT(*) FROM UNF_ECL WHERE
ECL_LABEL = '<<Field Name>>';
It will return count = 1
3. • Ensure that the Master Field selected
for deletion:
o is a Non-System field
The field is deleted from the UI.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 46 of 67
o is not associated with any link
type
o is not referenced in Calculation
Field configuration
o is not used in List/Multi-Value List
configuration
o is not referenced in any other
dependent configuration
4. 
• Delete it using the action provided in the
Toolbar.
• Ensure that system will show a proper user confirmation
message.
• Ensure that the message show is to the point usable and
free of any grammatical mistakes.
5. Case1# - User Enter Text Other than "Yes".
6. Enter some text other then "Yes" in the info message,
accept the confirmation proceed to delete the field.
The field will not be deleted.
7. Case2# - User Enter "Yes"
8. Enter "Yes" and accept the confirmation proceed to
delete the field.
Try this with
"Yes", "yes", "YES", "yES" 
27. It should accept the "Yes", it should not be case
sensitive.
28. The corresponding Field (ECL record for the
field) is deleted from the database.
9. Execute following query to verify that the field
is deleled from the DB as well
• SELECT COUNT(*) FROM UNF_ECL
WHERE ECL_LABEL = '<<Field
Name>>';
System will return the count = 0

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 47 of 67
### Verify explicit written confirmation is required before removing a field from a link type
### (BRU-B-25930) - [TC-491626]
Step No. 
Action Test Data Expected Result
1. Admin navigates to a link type's fields and
attempts to remove a field.
A confirmation dialog is
displayed with an explicit
written prompt (e.g., 'Are you
sure you want to remove this
field?').
2. Admin cancels the dialog. The field is NOT removed. Link
type fields remain unchanged.
3. Admin confirms removal. Field is removed from the link
type. A success message is
shown.
### Verify that system does not allow deleting system wide field if used in any link type. - [TC-
### 491617]
Step No. 
Action Test Data Expected Result
1. • Switch to "Allocate Fields to Link Type Tab"
• Select a link type, and Include a system wide
field in at least one link type.
• . The field is successfully included in the cho
link type.
2. Now try to delete this master field. i.e deleting
the field from the system.
• The deletion is blocked;
• The system shows an information m
instructing the user to first remove th
from link type.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 48 of 67
### Verify link type fields marked non-deletable cannot be removed or deleted - [TC-514703]
Step No. 
Action Test Data Expected Result
1. Navigate to the Configure Field module for
Link Type fields and select the link type.
The selected link type is opened and its co
review.
2. Execute the query provided for link type
fields to retrieve active, visible, non-system-
hidden fields where
ECL_ALLOW_DEL_COL = 'N' for the link
type
SELECT
e.ECL_LABEL AS Field_Name,
e.ECL_ALLOW_DEL_COL
FROM dbo.UNF_SAT s
JOIN dbo.UNF_ECL e
ON e.ECL_TBL_IND = 'SAT'
AND e.ECL_ETP_ID =
ISNULL(s.SAT_USE_ECL_OF_SAT_ID,
s.SAT_ID)
WHERE s.SAT_NAME = '<<Link Type
Name>>'
AND e.ECL_INACTIVE = 'N'
AND e.ECL_VISIBLE = 'Y'
AND e.ECL_SYSHIDDEN = 'N'
AND e.ECL_ALLOW_DEL_COL = 'N'
ORDER BY e.ECL_LABEL;
• The query returns the list of link typ
deletable.
• If it does not returns any field type t
selected link type.
3. Select any field returned by the query that is
currently included in the selected link type
and attempt to remove it from the link type
configuration.
The system prevents the removal of the fi
that the field cannot be removed because
4. From the system-wide field management
area for link type fields, attempt to delete
the same field whose
ECL_ALLOW_DEL_COL = 'N'.
The system blocks deletion of the field an
deleted because it is marked non-deletabl

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 49 of 67
### Verify that system prevent deleting the field that has dependent field and show a proper
### info message. - [TC-490504]
Step No. 
Action Test Data Expected Result
1. 
Preconditions:
• User should have System
Administrator permissions
• A List field exists and has
been configured as a parent
field for a dependent child
field
(e.g., Field Offer is created
where Discount is selected as
Dependent Field)
2. • Select the List field that
contains the values and is
mapped as the parent for
field
• Now attempt to delete the
selected field.
• System will not allow to delete such field.
• Ensure that a proper info message is to address
this scenario is provided.
• Ensure that message is grammatically correct and
usable.
### Verify that Delete list or multi-value will also delete its corresponding values from the DB.
### - [TC-514987]
Step No. 
Action Test Data Expected Result

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 50 of 67
1. Pre-Condition:
• Link Type exists.
• At least one List/Multi-Value field
is allocated to that Link Type.
• Allowed values (options) are
configured for that field in UI.
2. • Set <<Link Type Name>> in
the query and execute it.
• In results, locate your field
(example MV-Field).
• Confirm the Values column
shows the expected options (e.g.,
LOV - 01, LOV - 02, …).
DECLARE
@LinkTypeName
NVARCHAR(200) =
N'<<Link Type Name>>';
DECLARE @SAT_ID
BIGINT;
SELECT TOP (1) @SAT_ID
= SAT_ID
FROM dbo.UNF_SAT
WHERE SAT_NAME =
@LinkTypeName;
SELECT
@LinkTypeName AS [Link
Type],
e.ECL_LABEL AS [Field],
CASE e.ECL_FIELD_KIND
WHEN 'LOV' THEN 'List'
WHEN 'MCL' THEN 'Multi
Value' ELSE
e.ECL_FIELD_KIND END
AS [Type],
'[' + ISNULL(STUFF((
SELECT ', ' +
v.VAL_VALUE
FROM dbo.UNF_VAL v
Proper details of the fields
its values are displayed or
loaded.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 51 of 67
WHERE v.VAL_FOR_ID =
src.ValueEclId
ORDER BY
v.VAL_DISP_SEQ,
v.VAL_ID
FOR XML PATH(''), TYPE
).value('.',
'NVARCHAR(MAX)'), 1, 2, ''),
'') + ']' AS [Values]
FROM dbo.UNF_ECL e
OUTER APPLY (
SELECT TOP (1)
e2.ECL_ID AS ValueEclId
FROM dbo.UNF_ECL e2
WHERE
e2.ECL_TBL_IND='SAT'
AND
e2.ECL_DB_COL_NAME =
e.ECL_DB_COL_NAME
AND e2.ECL_ETP_ID IN
(@SAT_ID, 10)
ORDER BY
CASE WHEN EXISTS
(SELECT 1 FROM
dbo.UNF_VAL vv WHERE
vv.VAL_FOR_ID =
e2.ECL_ID) THEN 0 ELSE 1
END,
CASE WHEN
e2.ECL_ETP_ID =
@SAT_ID THEN 0 ELSE 1
END,
e2.ECL_ID DESC
) src
WHERE

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 52 of 67
e.ECL_TBL_IND='SAT'
AND
e.ECL_ETP_ID=@SAT_ID
AND e.ECL_FIELD_KIND
IN ('LOV','MCL')
ORDER BY e.ECL_LABEL;
3. Delete a List or Multi-Value system field
with the values.
All Allowed Value entries
defined specifically for
field are deleted along
with the field.
4. Execute the same query provided in the
step 1
System will not return the
value for delete fields.
### Configure Form Layout for Link Type - [CLLG-491777]
### Verify that user can configure the screen for the link type. - [TC-491634]
Step No. 
Action Test Data Expected Result
1. User navigates to a link type's Screen Layout
Configuration Wizard.
• Form layout editor is opened.
• System will show all the available fields for
selection in the wizard.
2. CASE 1 : Saving Screen without any field.
3. Do not select and field and try to save the
screen
System will not allow to save such screen without any
fields.
4. CASE 2 : Select Few Fields for the Screen
& Save the Screen.
5. • Select few fields from the availabe System will save the screen with the selected fields for
the link type.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 53 of 67
section and save the screen.
6. CASE 3: User can order the selected field
type.
7. • Order the fields on the screen and
save the screen.
System will save the screen with the selected fields in
the same order as user configured it.
8. CASE 4 : User can add a section for the
grouping the fields.
9. • Create a section and order the fields in
given sections.
System will save the screen with the section and fields
in them without any error.
10. CASE 5 : Resizing the field on the screen.
11. Try to resize the fields included in the screen System will not allow the user the resize the screen.
### Verify screen layout defined for the link type is stored in the DB correctly. - [TC-514925]
Step No. 
Action Test Data Expected Result
1. Create a screen for the selected link type and save
it
The screen for the selected link type will be saved.
2. CASE1 - Query the Screen layout Saved
in DB
3. Execute the following query with the
name of the field -
DECLARE @LinkTypeName
NVARCHAR(200) = N ' << Name of the
link type >>'
System will provide you the screen layout records
stored in the DB.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 54 of 67
SELECT
s.SAT_NAME,
f.FDG_FRM_TYPE,
f.FDG_ID,
f.FDG_FRM_NAME,
f.FDG_TMSTMP,
f.FDG_LST_UPD_BY_USR_NAME
FROM dbo.UNF_SAT s
JOIN dbo.UNF_FDG f
ON f.FDG_TBL_IND='SAT' AND
f.FDG_ETP_ID=s.SAT_ID
WHERE s.SAT_NAME=@LinkTypeName
ORDER BY f.FDG_FRM_TYPE,
f.FDG_TMSTMP DESC;
4. CASE2 - Query the fields saved in the
DB.
5. Execute the following query with the
name of the field -
DECLARE @LinkTypeName
NVARCHAR(200) = N'<<Name of the
Field>>';
;WITH S AS (
SELECT TOP (1) SAT_ID
FROM dbo.UNF_SAT
WHERE SAT_NAME = @LinkTypeName
),
L AS (
SELECT TOP (1) TRY_CONVERT(XML,
FDG_LAYOUT_DATA) AS X
FROM dbo.UNF_FDG
WHERE FDG_TBL_IND='SAT'
AND FDG_ETP_ID = (SELECT SAT_ID
System will list down the fields saved in the layout.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 55 of 67
FROM S)
AND FDG_FRM_TYPE='DL'
ORDER BY FDG_TMSTMP DESC,
FDG_ID DESC
),
F AS (
SELECT DISTINCT
n.value('(text())[1]','varchar(200)') AS
DB_Column
FROM L
CROSS APPLY X.nodes('//*[local-
name(.)="FieldName"]') t(n)
)
SELECT
f.DB_Column,
e.ECL_LABEL AS Field_Caption,
e.ECL_FIELD_KIND AS Field_Type
FROM F f
OUTER APPLY (
SELECT TOP (1) ECL_LABEL,
ECL_FIELD_KIND
FROM dbo.UNF_ECL
WHERE ECL_TBL_IND='SAT'
AND ECL_DB_COL_NAME =
f.DB_Column
AND ECL_INACTIVE='N'
ORDER BY ECL_ETP_ID DESC, ECL_ID
DESC
) e
ORDER BY e.ECL_LABEL, f.DB_Column;
### Verify changes to one link type's layout do NOT affect others configuation. - [TC-491635]
Step No. 
Action Test Data Expected Result

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 56 of 67
1. User configures form layout for Link Type A
with Field 1 at position 1.
Layout for Link Type A is saved.
2. User views Link Type B form layout. 
• Link Type B's layout is independent of Link Type A.
• Changes to one link type's layout do NOT affect
others.
### Verify that user cannot define multiple screens for the selected link type. - [TC-514933]
Step No. 
Action Test Data Expected Result
1. Select a link type and create a screen for it. • Screen for the link type will be saved.
2. Try to define another screen for the same
link type
• System will not allow the user to create a different scr
• Same screen is overwritten with the changes done.
### Remove a Field from a Link Type - [CLLG-491776]
### Verify admin can remove a field from a link type and master field is preserved - [TC-
### 491632]
Step No. 
Action Test Data Expected Result
1. Pre-Condition:
• Admin user is logged in.
• A Link Type is available with
a field configured from
Master Fields for Links.
• The field is currently
associated with the selected
.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 57 of 67
Link Type.
• Admin has access to
configure Link Type fields and
Master Fields.
2. Execute following query with the
name of the link type -
DECLARE @LinkTypeName
NVARCHAR(200) = N'<<Name of
the Link Type>>';
SELECT
s.SAT_NAME AS [Link Type],
e.ECL_LABEL AS [Field
Name],
e.ECL_DB_COL_NAME AS [DB
Column],
e.ECL_FIELD_KIND AS [Field
Type],
e.ECL_VISIBLE AS [Visible],
e.ECL_INACTIVE AS [Inactive],
e.ECL_SYSHIDDEN AS [System
Hidden],
e.ECL_DISP_SEQ AS [Display
Seq]
FROM dbo.UNF_SAT s
JOIN dbo.UNF_ECL e
ON e.ECL_TBL_IND = 'SAT'
AND e.ECL_ETP_ID =
ISNULL(s.SAT_USE_ECL_OF_SAT
_ID, s.SAT_ID)
WHERE s.SAT_NAME =
@LinkTypeName
ORDER BY e.ECL_DISP_SEQ,
It will show all the fields added for the link type
for now.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 58 of 67
e.ECL_LABEL;
3. • Navigate to the Configure
Link Type Fields and switch
to the "Allocate Fields to
Link Types" tab and select
the required Link Type.
• Select the fields and remove
the configured field from the
Link Type.
• Confirm the explicit
prompt/message displayed by
the system.
• The confirmation prompt is displayed.
• After confirmation, the field is removed
from the selected Link Type.
4. Execute following query with the
name of the link type -
DECLARE @LinkTypeName
NVARCHAR(200) = N'<<Name of
the Link Type>>';
SELECT
s.SAT_NAME AS [Link Type],
e.ECL_LABEL AS [Field
Name],
e.ECL_DB_COL_NAME AS [DB
Column],
e.ECL_FIELD_KIND AS [Field
Type],
e.ECL_VISIBLE AS [Visible],
e.ECL_INACTIVE AS [Inactive],
e.ECL_SYSHIDDEN AS [System
Hidden],
e.ECL_DISP_SEQ AS [Display
Seq]
You will see that removed fields will not be
shown in the list now.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 59 of 67
FROM dbo.UNF_SAT s
JOIN dbo.UNF_ECL e
ON e.ECL_TBL_IND = 'SAT'
AND e.ECL_ETP_ID =
ISNULL(s.SAT_USE_ECL_OF_SAT
_ID, s.SAT_ID)
WHERE s.SAT_NAME =
@LinkTypeName
ORDER BY e.ECL_DISP_SEQ,
e.ECL_LABEL;
5. Navigate to Master Fields → Links
and search for the removed field.
• The removed field still exists as a
Master Field.
• Removing a field from a Link Type does
not delete the corresponding Master
Field.
6. Return to the Link Type field
configuration and re-add the same
Master Field to the Link Type. 29. The field can be successfully re-
added to the Link Type without any
error.
30. The field is displayed correctly in
the Link Type configuration.
### Verify that system does not allow removing or deleting fields when ECL_ALLOW_DEL_COL
### is N - [TC-514989]
Step No. 
Action Test Data Expected Result
1. CASE 1# - Removing Field from the Link
Type.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 60 of 67
2. Pre-Condition:
• User is navigated to the Configure Link
Type Field Module
• User selected a link type
3. Fire below query on connected DB -
SELECT DISTINCT ECL_LABEL,
ECL_ALLOW_DEL_COL
FROM UNF_ECL
WHERE ECL_ALLOW_DEL_COL = 'N'
AND ECL_INACTIVE = 'N' -- Ensures the
field is active
AND ECL_VISIBLE = 'Y' -- Ensures the
field is visible
AND ECL_SYSHIDDEN = 'N'; -- Ensures
it's not a system-hidden field
It will return the fields which cannot be removed
from the record types.
4. Now select any of such field included in a link
type and attempt to remove it from that record
type.
The system blocks removal and indicates that the
field cannot be removed because it is marked non-
deletable.
5. CASE 2# - Deleting the System-Wide Master
Field.
6. Pre-Condition:
• User is navigated to the Configure Link
Type Field Module
7. From the system wide field management,
attempt to delete a field whose
ECL_ALLOW_DEL_COL = 'N'.
The system prevents deletion of the field and
displays that such crucial fields cannot be deleted.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 61 of 67
### Security - [CLLG-514657]
### Verify that user with configure link type permission can manage fields for the link type. -
### [TC-514949]
Step No. 
Action Test Data Expected Result
1. CASE1# - When non system admin user is
logged in.
2. Log in as a non-system-administrator user and
attempt to add, edit, or delete a field.
The user is prevented from performing add/edit/dele
operations on fields, with appropriate error or disabl
controls.
3. CASE2# - When user with Configure Record
Type FIelds permission is logged in
4. Precondition -
Manage User Accounts > User > Global Permission
> Assign "Configure Link Type Field" permission.
5. • Log in as a non-system-administrator user
having the "Configure Link Type Fields"
global permission
• Navigate to the Link Type Field Configuration
Editor in the Administration.
• Attempt to add, edit, or delete a field.
User can successfully add, edit, and delete fields, as
the given permission.
6. CASE3# - When System Admin user is logged
in.
7. Log in with a user having System Administrator
permission & perform the Add, Update or Delete
operation.
The system administrator can successfully add, edit
delete fields, as permitted.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 62 of 67
### Audit Log - [CLLG-514875]
### Verify proper Audit Log creation for the Text, Date, Numeric, Boolean, Project, User and
### Team Member Feilds. - [TC-514878]
Step No. 
Action Test Data Expected Result
1. Change caption • Text
• Large Text
• Rich Text
• Date
• Date Time
• Time Only
• Numeric
• Decimal
• True / False
• Audit log generated
• Old value and New value for the field is sho
2. Change the Field Size (Wherever Applicable) • Audit log generated
• Old value and New value for the field is sho
3. Update usage hint • Audit log generated.
• Old value and New value for the field is sho
4. Include field in record type 31. Proper audit log specific to the actio
generated
32. Ensure that the log is accurate and
5. Remove field from record type • Proper audit log specific to the action perfo
• Ensure that the log is accurate and meanin

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 63 of 67
6. Delete field (System Wide) • Proper audit log specific to the action perfo
• Ensure that the log is accurate and meanin
7. SELECT
ISNULL(ALG_MSTR_NAME, '-') AS [MSTR_NAME],
ISNULL(ALG_ACT_NAME, '-') AS [Action],
ISNULL(ALG_MSTR_NAME, '-') AS [Record],
ISNULL(ALG_LOG_MEMO, '-') AS [Summary],
ISNULL(ALG_MSTR_PRJ_NAME, '-') AS [Project],
ISNULL(ALG_CRT_BY_USR_NAME, '-') AS [Person],
ALG_CRT_DT AS [Date],
ISNULL(ALG_MSTR_DISP_ID, '-') AS [ID],
ISNULL(ALG_MSTR_ETP_NAME, '-') AS [Record
Type],
ISNULL(CAST(ALG_MSTR_VERSION_DISP AS
VARCHAR(20)), '-') AS [Version]
FROM
UNF_ALG
WHERE ALG_ACT_INTRNL_CODE != 'SESS_LI' AND
ALG_ACT_INTRNL_CODE != 'SESS_TO'
ORDER BY ALG_CRT_DT DESC;
• Proper audit log specific to the action performed is
• Ensure that the log is accurate and meaningful.
### Verify proper Audit Log creation for the Calculated Field, List / Multi-Value field. - [TC-
### 514873]
Step No. 
Action Test Data Expected Result
1. Modify Caption • Audit log generated
• Old value and New value for the field is shown
log.
2. Modify Usage Hint Audit log generated

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 64 of 67
3. You use the following query to for audit log
verification
SELECT
ISNULL(ALG_ACT_NAME, '-') AS [Action],
ISNULL(ALG_MSTR_NAME, '-') AS [Record],
ISNULL(ALG_LOG_MEMO, '-') AS [Summary],
ISNULL(ALG_MSTR_PRJ_NAME, '-') AS [Project],
ISNULL(ALG_CRT_BY_USR_NAME, '-') AS [Person],
ALG_CRT_DT AS [Date],
ISNULL(ALG_MSTR_DISP_ID, '-') AS [ID],
ISNULL(ALG_MSTR_ETP_NAME, '-') AS [Record Type],
ISNULL(CAST(ALG_MSTR_VERSION_DISP AS VARCHAR(20)), '-
') AS [Version]
FROM
UNF_ALG
WHERE ALG_MSTR_NAME != 'Background Service'
ORDER BY
ALG_CRT_DT DESC;
Ensure that accurate logs for the fields are shown are
shown.
4. CASE1# - Field Type: List / Multi-Value
5. Configure Allowed Values
• Add value
• Edit value
o Modify Value Field
o Weightage:
o Icon:
o Usage Hint:
• Undelete
• Delete value
• Proper Audit log, specific to the operation and
field will be generated.
• Ensure the log is usable and accurate.
6. Switch Value Source
• Define values manually
• Reuse system list
33. Proper Audit Log for the same will be
generated.
34. Ensure the log is usable and accurate.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 65 of 67
o Select Source List
o Remove Source List
7. Configure Dependency
• Make dependent on another list
• Remove dependency
• Proper Audit Log for the same will be generated
• Ensure the log is usable and accurate.
8. CASE 2# – Field Type: Calculation Formula
9. Update formula logic • Proper log is generated for the calculation.
• As value is stored in xml format it will not show
old and new values in the log
10. Update Formula Language. Update Field Size. • Proper log is generated for the calculation.
• Old and New Value will be shown in log.
11. Change allowed record types • Proper log is generated
• Ensure the log is usable and accurate.
### Verify the audit logging of all System list changes and Allowed Values modifications. -
### [TC-488495]
Step No. 
Action Test Data Expected Result
1. System List Specific
• Create the New System List.
• Modify List Name.
• Modify List Description.
You can use the following query for the
proper audit log -
SELECT
ISNULL(ALG_ACT_NAME, '-') AS
[Action],
ISNULL(ALG_MSTR_NAME, '-') AS
• Proper Audit Log for the same will be genera
• Ensure the log is usable and accurate in ALG

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 66 of 67
• Delete List [Record],
ISNULL(ALG_LOG_MEMO, '-') AS
[Summary],
ISNULL(ALG_MSTR_PRJ_NAME, '-
') AS [Project],
ISNULL(ALG_CRT_BY_USR_NAME, '-
') AS [Person],
ALG_CRT_DT AS [Date],
ISNULL(ALG_MSTR_DISP_ID, '-')
AS [ID],
ISNULL(ALG_MSTR_ETP_NAME, '-
') AS [Record Type],
ISNULL(CAST(ALG_MSTR_VERSION
_DISP AS VARCHAR(20)), '-') AS
[Version]
FROM
UNF_ALG
WHERE ALG_MSTR_NAME !=
'Background Service'
ORDER BY
ALG_CRT_DT DESC;
2. Configuration of its Allowed
Values
• Add value
• Edit value
o Modify Value Field
o Weightage:
o Icon:
o Usage Hint:
• Undelete
• Delete value
• Proper Audit log, specific to the operation an
generated.
• Ensure the log is usable and accurate.

---

Test Report
18-Aug-26 TopTeam Requirements - Test Cases Page 67 of 67
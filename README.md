# NoPressure!

Race position widget URL generator for XCTrack & Alfapilot


### How to use
- For Flymaster, pick your group and pilot.
- For PWC, enter your PWC pilot number. The same `/pwc/<number>` URL follows the newest competition on [PWCA scoring](https://scoring.pwca.org/) and its latest task with results. The widget shows your task rank, leading points and percentage of the best leading score.
- Copy the generated URL.
- In XCTrack or Alfapilot look for the "website widget" (at the bottom of the list) and paste the URL.

The widget will refresh every minute in the background. No need to set a refresh rate in the widget options. If the position data is older than 3 minutes (e.g. bad connection in the air) the digits turn red.

### Limitations
- This is a beta. Feel free to report any issues or suggestions!
- PWC shows `?` when the latest competition has no scored tasks yet or your number is missing from the selected task.
- Flymaster groups have a 4 minute delay.

<img width="477" alt="Screenshot 2023-09-18 at 11 49 24" src="https://github.com/JEK58/NoPressure/assets/35194489/e6e60a75-81ff-489e-9d70-0ba9f0bc22b8">

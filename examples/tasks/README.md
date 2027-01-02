# Tasks

A task list to read: a whole app on the components.

```sh
blood run tasks.main
blood test examples/tasks
```

Read `core.blood` first: it is the app with no window. Then `screens.blood` draws it, `app.blood` puts a window around it, `store.blood`
keeps it in a file and `main.blood` runs the loop. `core_tests.blood` and `app_tests.blood` show how each is tested.

`gallery.blood`, `gallery_tests.blood`, `specimens_tests.blood` and `aligned_tests.blood` try the whole kit; an app needs none of them.

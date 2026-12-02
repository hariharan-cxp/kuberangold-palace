package com.kuberangold.palace.bag;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Removes abandoned guest bags at startup; a scheduled job can replace this once operations are defined. */
@Component
class IdleGuestBagCleanup implements ApplicationRunner {
    private final BagService bags;

    IdleGuestBagCleanup(BagService bags) {
        this.bags = bags;
    }

    @Override
    public void run(ApplicationArguments args) {
        bags.removeIdleGuestBags();
    }
}
